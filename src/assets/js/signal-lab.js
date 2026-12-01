'use strict';

(function () {
  const lab = document.querySelector('[data-signal-lab]');
  const form = lab.querySelector('form');
  const selection = form.elements.transform;
  const sliders = lab.querySelector('[data-lab-sliders]');
  const inputCanvas = lab.querySelector('[data-lab-input]');
  const outputCanvas = lab.querySelector('[data-lab-output]');
  const inputTitle = lab.querySelector('[data-lab-input-caption]');
  const outputTitle = lab.querySelector('[data-lab-output-caption]');
  const result = lab.querySelector('[data-lab-result]');
  const note = lab.querySelector('[data-lab-note]');
  const TAU = Math.PI * 2;

  const transforms = {
    continuous: [
      ['fourier', '连续傅里叶变换'],
      ['laplace', '拉普拉斯变换（单边）'],
      ['hilbert', '希尔伯特变换']
    ],
    discrete: [
      ['dtft', '离散时间傅里叶变换（DTFT）'],
      ['dft', '离散傅里叶变换（DFT）'],
      ['z', 'Z 变换']
    ]
  };

  const parameters = {
    amplitude: ['振幅 A', 0.25, 2.5, 0.05, 1, ''],
    duration: ['脉冲宽度 T', 0.25, 2.5, 0.05, 1, ' s'],
    sigma: ['实部 σ', -1, 2, 0.05, 0.5, ' s⁻¹'],
    frequency: ['信号频率', 1, 35, 0.5, 9, ' Hz'],
    sampleRate: ['采样率', 12, 60, 1, 24, ' Hz'],
    count: ['样本数 N', 8, 64, 1, 24, ''],
    decay: ['衰减系数 a', 0.2, 0.95, 0.01, 0.8, ''],
    radius: ['观察半径 r', 0.8, 1.5, 0.01, 1, '']
  };

  const controls = {
    fourier: ['amplitude', 'duration'],
    laplace: ['amplitude', 'duration', 'sigma'],
    hilbert: ['amplitude', 'frequency'],
    dtft: ['frequency', 'sampleRate', 'count'],
    dft: ['frequency', 'sampleRate', 'count'],
    z: ['decay', 'count', 'radius']
  };

  const values = Object.fromEntries(Object.entries(parameters).map(([key, item]) => [key, item[4]]));
  const previous = { continuous: 'fourier', discrete: 'dtft' };

  function range(first, last, count, ordinate) {
    return Array.from({ length: count }, (_, index) => {
      const x = first + (last - first) * index / (count - 1);
      return [x, ordinate(x)];
    });
  }

  function continuous(type) {
    const { amplitude, duration, sigma, frequency } = values;

    if (type === 'hilbert') {
      const limit = 3 / frequency;
      return {
        input: range(0, limit, 241, t => amplitude * Math.cos(TAU * frequency * t)),
        output: range(0, limit, 241, t => amplitude * Math.sin(TAU * frequency * t)),
        inputLabel: '余弦信号 x(t)',
        outputLabel: '希尔伯特变换 H{x}(t)',
        inputUnit: '时间 t（s）',
        outputUnit: '时间 t（s）',
        result: '输入频率 ' + frequency + ' Hz，输出仍是同频率、同振幅的正弦信号。',
        note: '按 H{cos(2πft)} = sin(2πft) 作图。对这个纯余弦，输出比输入滞后四分之一个周期。横轴显示三个周期。'
      };
    }

    const real = type === 'laplace' ? sigma : 0;
    const tail = Math.exp(-real * duration);
    const measure = f => {
      const w = TAU * f;
      const denominator = Math.hypot(real, w);
      if (denominator < 1e-10) {
        return amplitude * duration;
      }
      return amplitude * Math.hypot(1 - tail * Math.cos(w * duration), tail * Math.sin(w * duration)) / denominator;
    };

    return {
      input: [[-0.5, 0], [0, 0], [0, amplitude], [duration, amplitude], [duration, 0], [3, 0]],
      output: range(-8, 8, 321, measure),
      inputLabel: '矩形脉冲 x(t)',
      outputLabel: type === 'laplace' ? '幅值 |X(σ + j2πf)|' : '频谱幅值 |X(f)|',
      inputUnit: '时间 t（s）',
      outputUnit: '频率 f（Hz）',
      result: type === 'laplace'
        ? '沿实部 σ = ' + sigma + ' s⁻¹ 取一条截线，f = 0 时幅值为 ' + number(measure(0)) + '。'
        : '零频幅值为 ' + number(measure(0)) + '，第一对零点在 ±' + number(1 / duration) + ' Hz。',
      note: type === 'laplace'
        ? '改变 σ 可以比较不同竖直截线。把 σ 调到 0，此处的截线就是同一脉冲的傅里叶变换。'
        : '把脉冲拉宽，看看频谱的主瓣如何变窄。图中显示上述矩形脉冲的解析幅值。'
    };
  }

  function discrete(type) {
    const { frequency, sampleRate, count, decay, radius } = values;
    const zTransform = type === 'z';
    const input = Array.from({ length: count }, (_, index) => [
      index, zTransform ? decay ** index : Math.cos(TAU * frequency * index / sampleRate)
    ]);
    const magnitude = omega => {
      let real = 0;
      let imaginary = 0;

      for (const [index, sample] of input) {
        const value = zTransform ? sample / radius ** index : sample;
        real += value * Math.cos(omega * index);
        imaginary -= value * Math.sin(omega * index);
      }

      return Math.hypot(real, imaginary) / (zTransform ? 1 : count);
    };

    if (zTransform) {
      return {
        input, output: range(-1, 1, 241, w => magnitude(w * Math.PI)), stems: true,
        inputLabel: '截断指数序列 x[n]', outputLabel: 'Z 变换幅值 |X(r·eʲω)|',
        inputUnit: '样本序号 n', outputUnit: '归一化角频率 ω/π',
        result: '观察半径 r = ' + radius + '，共 ' + count + ' 个样本，ω = 0 时幅值为 ' + number(magnitude(0)) + '。',
        note: '这里对有限长指数序列求和。r = 1 是单位圆，对应同一序列的 DTFT。'
      };
    }

    const isDft = type === 'dft';
    const nyquist = sampleRate / 2;
    const output = isDft
      ? Array.from({ length: count }, (_, index) => {
        const bin = index - Math.floor(count / 2);
        return [bin * sampleRate / count, magnitude(TAU * bin / count)];
      })
      : range(-nyquist, nyquist, 321, f => magnitude(TAU * f / sampleRate));
    const alias = Math.abs(((frequency + nyquist) % sampleRate) - nyquist);

    return {
      input, output, stems: true, outputStems: isDft, domain: [-nyquist, nyquist],
      inputLabel: '采样后的余弦 x[n]', outputLabel: isDft ? 'DFT 频点 |X[k]| / N' : 'DTFT 幅值 |X(f)| / N',
      inputUnit: '样本序号 n', outputUnit: '频率 f（Hz）',
      result: '奈奎斯特频率 ' + nyquist + ' Hz，折叠后的频率 ' + number(alias) + ' Hz。'
        + (isDft ? '相邻 DFT 频点间隔 ' + number(sampleRate / count) + ' Hz。' : ''),
      note: '把信号频率调到采样率的一半以上，可以看到混叠。这里截取有限个样本，所以谱峰可能有展宽或泄漏。'
    };
  }

  function number(value) {
    return new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 3 }).format(value);
  }

  function draw(canvas, points, unit, stems, domain, color) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) {
      return;
    }

    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(scale * width);
    canvas.height = Math.round(scale * height);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const style = getComputedStyle(lab);
    const xMin = domain?.[0] ?? points[0][0];
    const xMax = domain?.[1] ?? points.at(-1)[0];
    const yValues = points.map(point => point[1]);
    const yMin = Math.min(0, ...yValues);
    const yMax = Math.max(0.001, ...yValues) * 1.08;
    const left = width < 310 ? 48 : 55;
    const top = 16;
    const right = width - 19;
    const bottom = height - 48;
    const xAt = x => left + (x - xMin) / (xMax - xMin) * (right - left);
    const yAt = y => bottom - (y - yMin) / (yMax - yMin) * (bottom - top);

    ctx.font = '11px system-ui, sans-serif';
    ctx.strokeStyle = style.getPropertyValue('--border-color');
    ctx.fillStyle = style.getPropertyValue('--text-secondary');

    for (let index = 0; index <= 4; index += 1) {
      const xValue = xMin + (xMax - xMin) * index / 4;
      const yValue = yMin + (yMax - yMin) * index / 4;
      const x = xAt(xValue);
      const y = yAt(yValue);

      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillText(number(yValue), left - 6, y + 4);
      ctx.textAlign = 'center';
      ctx.fillText(number(xValue), x, bottom + 17);
    }

    const zero = yAt(0);
    ctx.beginPath();
    ctx.moveTo(left, zero);
    ctx.lineTo(right, zero);
    ctx.stroke();
    ctx.fillText(unit, (right + left) / 2, height - 8);

    ctx.strokeStyle = style.getPropertyValue(color);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = stems ? 1.5 : 2;
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (stems) {
        ctx.moveTo(xAt(x), zero);
      } else if (index === 0) {
        ctx.moveTo(xAt(x), yAt(y));
      }
      ctx.lineTo(xAt(x), yAt(y));
    });
    ctx.stroke();

    if (stems) {
      for (const [x, y] of points) {
        ctx.beginPath();
        ctx.arc(xAt(x), yAt(y), width < 300 ? 2 : 2.5, 0, TAU);
        ctx.fill();
      }
    }
  }

  function render() {
    const type = selection.value;
    const data = form.elements.domain.value === 'continuous' ? continuous(type) : discrete(type);
    inputTitle.textContent = data.inputLabel;
    outputTitle.textContent = data.outputLabel;
    result.textContent = data.result;
    note.textContent = data.note;
    inputCanvas.setAttribute('aria-label', data.inputLabel + '，横轴为' + data.inputUnit);
    outputCanvas.setAttribute('aria-label', data.outputLabel + '，横轴为' + data.outputUnit);
    draw(inputCanvas, data.input, data.inputUnit, data.stems, null, '--accent');
    draw(outputCanvas, data.output, data.outputUnit, data.outputStems, data.domain, '--lab-output');
  }

  function renderControls() {
    sliders.replaceChildren(...controls[selection.value].map(key => {
      const [labelText, min, max, step, , unit] = parameters[key];
      const label = document.createElement('label');
      const text = document.createElement('span');
      const display = document.createElement('output');
      const input = document.createElement('input');
      text.textContent = labelText;
      display.textContent = values[key] + unit;
      input.type = 'range';
      input.min = min;
      input.max = max;
      input.step = step;
      input.value = values[key];
      input.setAttribute('aria-label', labelText);
      input.addEventListener('input', () => {
        values[key] = Number(input.value);
        display.textContent = input.value + unit;
        render();
      });
      label.append(text, display, input);
      return label;
    }));
    render();
  }

  function setDomain() {
    const domain = form.elements.domain.value;
    selection.replaceChildren(...transforms[domain].map(([value, label]) => new Option(label, value)));
    selection.value = previous[domain];
    renderControls();
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.querySelector('.lab-domain').addEventListener('change', setDomain);
  selection.addEventListener('change', () => {
    previous[form.elements.domain.value] = selection.value;
    renderControls();
  });
  lab.hidden = false;
  setDomain();
  new ResizeObserver(render).observe(inputCanvas);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
}());
