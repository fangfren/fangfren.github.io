'use strict';

(function () {
  const lab = document.querySelector('[data-signal-lab]');
  const panel = lab.closest('details');
  const form = lab.querySelector('form');
  const selection = form.elements.transform;
  const sliders = lab.querySelector('[data-lab-sliders]');
  const inputCanvas = lab.querySelector('[data-lab-input]');
  const outputCanvas = lab.querySelector('[data-lab-output]');
  const inputTitle = lab.querySelector('[data-lab-input-caption]');
  const outputTitle = lab.querySelector('[data-lab-output-caption]');
  const legend = lab.querySelector('[data-lab-legend]');
  const result = lab.querySelector('[data-lab-result]');
  const note = lab.querySelector('[data-lab-note]');
  const raiseRate = lab.querySelector('[data-lab-raise-rate]');
  const TAU = 2 * Math.PI;
  const frequencyLimit = 80;
  const formatter = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 3, useGrouping: false });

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
    frequency: ['信号频率', 1, 60, 0.5, 15, ' Hz'],
    sampleRate: ['采样率', 8, frequencyLimit * 2, 1, 24, ' Hz'],
    observation: ['观测时长', 0.25, 2, 0.05, 1, ' s'],
    count: ['样本数 N', 8, 64, 1, 24, ''],
    decay: ['衰减系数 a', 0.2, 0.95, 0.01, 0.8, ''],
    radius: ['观察半径 r', 0.8, 1.5, 0.01, 1, '']
  };

  const controls = {
    fourier: ['amplitude', 'duration'],
    laplace: ['amplitude', 'duration', 'sigma'],
    hilbert: ['amplitude', 'frequency'],
    dtft: ['frequency', 'sampleRate', 'observation'],
    dft: ['frequency', 'sampleRate', 'observation'],
    z: ['decay', 'count', 'radius']
  };

  const values = Object.fromEntries(Object.entries(parameters).map(([key, item]) => [key, item[4]]));
  const previous = { continuous: 'fourier', discrete: 'dtft' };
  let renderFrame = 0;

  function number(value) {
    return formatter.format(Math.abs(value) < 1e-10 ? 0 : value);
  }

  function range(first, last, count, ordinate) {
    return Array.from({ length: count }, (_, index) => {
      const x = first + (last - first) * index / (count - 1);
      return [x, ordinate(x)];
    });
  }

  function trace(points, color, options) {
    return { points, color, ...options };
  }

  function continuous(type) {
    const { amplitude, duration, sigma, frequency } = values;

    if (type === 'hilbert') {
      return {
        input: [trace(range(0, 0.35, 321, t => amplitude * Math.cos(TAU * frequency * t)), 'input')],
        output: [trace(range(0, 0.35, 321, t => amplitude * Math.sin(TAU * frequency * t)), 'output')],
        inputLabel: '余弦信号 x(t)', outputLabel: '希尔伯特变换 H{x}(t)',
        inputUnit: '时间（s）', outputUnit: '时间（s）',
        inputY: [-2.6, 2.6], outputY: [-2.6, 2.6],
        result: '频率 ' + number(frequency) + ' Hz，振幅 ' + number(amplitude) + '。',
        note: '横轴固定显示同一段时间。输出是同频、同振幅的正弦，相位比输入滞后 90°。'
      };
    }

    const isLaplace = type === 'laplace';
    const real = isLaplace ? sigma : 0;
    const tail = Math.exp(-real * duration);
    const measure = f => {
      const w = TAU * f;
      const denominator = Math.hypot(real, w);
      if (denominator < 1e-10) return amplitude * duration;
      return amplitude * Math.hypot(1 - tail * Math.cos(w * duration), tail * Math.sin(w * duration)) / denominator;
    };

    const pulse = [[-0.4, 0], [0, 0], [0, amplitude], [duration, amplitude], [duration, 0], [2.8, 0]];
    return {
      input: [trace(pulse, 'input')],
      output: [trace(range(-8, 8, 321, measure), 'output')],
      inputLabel: '矩形脉冲 x(t)',
      outputLabel: isLaplace ? '幅值 |X(σ + j2πf)|' : '频谱幅值 |X(f)|',
      inputUnit: '时间（s）', outputUnit: '频率（Hz）',
      inputY: [0, 2.6],
      result: isLaplace
        ? 'σ = ' + number(sigma) + ' s⁻¹，零频幅值 ' + number(measure(0)) + '。'
        : '零频幅值 ' + number(measure(0)) + '，第一对零点位于 ±' + number(1 / duration) + ' Hz。',
      note: isLaplace
        ? '把 σ 调到 0，这条截线就是同一个脉冲的傅里叶变换。'
        : '把脉冲拉宽，看看频谱中央的主瓣怎样变窄。'
    };
  }

  function magnitude(samples, omega, radius) {
    let real = 0;
    let imaginary = 0;

    for (let index = 0; index < samples.length; index += 1) {
      const value = radius === 1 ? samples[index] : samples[index] / radius ** index;
      real += value * Math.cos(omega * index);
      imaginary -= value * Math.sin(omega * index);
    }
    return Math.hypot(real, imaginary);
  }

  function zTransform() {
    const { count, decay, radius } = values;
    const samples = Array.from({ length: count }, (_, index) => decay ** index);
    const input = samples.map((sample, index) => [index, sample]);

    return {
      input: [trace(input, 'samples', { stems: true })],
      output: [trace(range(-1, 1, 241, w => magnitude(samples, w * Math.PI, radius)), 'output')],
      inputLabel: '截断指数序列 x[n]', outputLabel: 'Z 变换幅值 |X(r·eʲω)|',
      inputUnit: '样本序号 n', outputUnit: '归一化角频率 ω/π',
      inputY: [0, 1.1],
      result: '半径 r = ' + number(radius) + '，共 ' + count + ' 个样本，ω = 0 处的幅值为 ' + number(magnitude(samples, 0, radius)) + '。',
      note: '图中沿所选半径取一圈。当 r = 1 时，得到同一序列的 DTFT。'
    };
  }

  function sampledCosine(type) {
    const { frequency, sampleRate, observation } = values;
    const count = Math.round(sampleRate * observation);
    const samples = Array.from({ length: count }, (_, index) => Math.cos(TAU * frequency * index / sampleRate));
    const nyquist = sampleRate / 2;
    const alias = Math.abs(((frequency + nyquist) % sampleRate) - nyquist);
    const zoom = Math.min(observation, 0.4);
    const undersampled = frequency > nyquist;
    const isDft = type === 'dft';
    const input = [
      trace(range(0, zoom, 321, t => Math.cos(TAU * frequency * t)), 'input', { label: '原信号' })
    ];

    if (undersampled) {
      input.push(trace(range(0, zoom, 321, t => Math.cos(TAU * alias * t)), 'alias', { label: '混叠后的波形', dashed: true }));
    }

    const dots = samples.slice(0, Math.floor(zoom * sampleRate) + 1)
      .map((sample, index) => [index / sampleRate, sample]);
    input.push(trace(dots, 'samples', { label: '采样点', stems: true }));

    const spectrum = isDft
      ? Array.from({ length: Math.floor(count / 2) + 1 }, (_, bin) => [
        bin * sampleRate / count, magnitude(samples, TAU * bin / count, 1) / count
      ])
      : range(0, nyquist, 321, f => magnitude(samples, TAU * f / sampleRate, 1) / count);

    const state = undersampled
      ? '发生混叠，' + number(frequency) + ' Hz 折叠到 ' + number(alias) + ' Hz'
      : (frequency === nyquist ? '信号频率等于奈奎斯特频率' : '表观频率 ' + number(alias) + ' Hz');
    const resolution = isDft ? ' · DFT 频点间隔 ' + number(sampleRate / count) + ' Hz' : '';

    return {
      input,
      output: [trace(spectrum, 'output', { stems: isDft })],
      inputLabel: '采样前后的波形', outputLabel: isDft ? 'DFT 正频率频点 |X[k]| / N' : 'DTFT 正频率幅值 |X(f)| / N',
      inputUnit: '时间（s）', outputUnit: '频率（Hz）',
      inputX: [0, zoom], inputY: [-1.1, 1.1], outputX: [0, frequencyLimit], outputY: [0, 1.04],
      nyquist, raiseTo: undersampled ? Math.ceil(frequency * 2 + 8) : null,
      result: state + '。采样率 ' + number(sampleRate) + ' Hz · 奈奎斯特频率 ' + number(nyquist)
        + ' Hz · ' + count + ' 个样本' + resolution,
      note: '左图固定显示观测开始的一小段时间，采样率越高，采样点越密。右图灰区在本次的奈奎斯特频率之外。'
    };
  }

  function draw(canvas, series, unit, xDomain, yDomain, nyquist) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;

    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(scale * width);
    canvas.height = Math.round(scale * height);
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const style = getComputedStyle(lab);
    const color = name => style.getPropertyValue(name).trim();
    const all = series.flatMap(line => line.points);
    const [xMin, xMax] = xDomain || [Math.min(...all.map(point => point[0])), Math.max(...all.map(point => point[0]))];
    const [yMin, yMax] = yDomain || [0, Math.max(0.001, ...all.map(point => point[1])) * 1.08];
    const left = 47;
    const right = width - 14;
    const top = 14;
    const bottom = height - 44;
    const xAt = x => left + (x - xMin) / (xMax - xMin) * (right - left);
    const yAt = y => bottom - (y - yMin) / (yMax - yMin) * (bottom - top);

    if (nyquist !== undefined && nyquist < xMax) {
      ctx.fillStyle = color('--lab-outside');
      const boundary = xAt(nyquist);
      ctx.fillRect(boundary, top, right - boundary, bottom - top);
      ctx.strokeStyle = color('--text-muted');
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(boundary, top);
      ctx.lineTo(boundary, bottom);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = '12px system-ui, sans-serif';
    ctx.strokeStyle = color('--border-color');
    ctx.fillStyle = color('--text-secondary');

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

    ctx.fillText(unit, (right + left) / 2, height - 6);
    const zero = yAt(0);
    for (const line of series) {
      ctx.strokeStyle = color('--lab-' + line.color);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = line.stems ? 1.15 : 1.8;
      ctx.setLineDash(line.dashed ? [5, 4] : []);
      ctx.beginPath();

      line.points.forEach(([x, y], index) => {
        if (line.stems) ctx.moveTo(xAt(x), zero);
        else if (index === 0) ctx.moveTo(xAt(x), yAt(y));
        ctx.lineTo(xAt(x), yAt(y));
      });

      ctx.stroke();
      ctx.setLineDash([]);

      if (line.stems) {
        for (const [x, y] of line.points) {
          ctx.beginPath();
          ctx.arc(xAt(x), yAt(y), 2, 0, TAU);
          ctx.fill();
        }
      }
    }
  }

  function render() {
    if (!panel.open) return;
    const type = selection.value;
    const data = form.elements.domain.value === 'continuous'
      ? continuous(type)
      : type === 'z' ? zTransform() : sampledCosine(type);

    inputTitle.textContent = data.inputLabel;
    outputTitle.textContent = data.outputLabel;
    result.textContent = data.result;
    note.textContent = data.note;
    raiseRate.hidden = data.raiseTo == null;
    if (data.raiseTo != null) {
      raiseRate.textContent = '把采样率调到 ' + data.raiseTo + ' Hz';
      raiseRate.dataset.rate = String(data.raiseTo);
    }

    legend.replaceChildren(...data.input.filter(line => line.label).map(line => {
      const item = document.createElement('li');
      item.dataset.trace = line.color;
      item.textContent = line.label;
      return item;
    }));
    inputCanvas.setAttribute('aria-label', data.inputLabel + '，横轴为' + data.inputUnit);
    outputCanvas.setAttribute('aria-label', data.outputLabel + '，横轴为' + data.outputUnit);
    draw(inputCanvas, data.input, data.inputUnit, data.inputX, data.inputY);
    draw(outputCanvas, data.output, data.outputUnit, data.outputX, data.outputY, data.nyquist);
  }

  function queueRender() {
    if (renderFrame) return;
    renderFrame = requestAnimationFrame(() => {
      renderFrame = 0;
      render();
    });
  }

  function renderControls() {
    sliders.replaceChildren(...controls[selection.value].map(key => {
      const [labelText, min, max, step, , unit] = parameters[key];
      const label = document.createElement('label');
      const text = document.createElement('span');
      const display = document.createElement('output');
      const input = document.createElement('input');
      text.textContent = labelText;
      display.textContent = number(values[key]) + unit;
      input.type = 'range';
      input.name = key;
      input.min = min;
      input.max = max;
      input.step = step;
      input.value = values[key];
      input.setAttribute('aria-label', labelText);
      input.addEventListener('input', () => {
        values[key] = Number(input.value);
        display.textContent = number(values[key]) + unit;
        queueRender();
      });
      label.append(text, display, input);
      return label;
    }));
    queueRender();
  }

  function setDomain() {
    const domain = form.elements.domain.value;
    selection.replaceChildren(...transforms[domain].map(([value, label]) => new Option(label, value)));
    selection.value = previous[domain];
    renderControls();
  }

  function openFromAnchor() {
    if (location.hash !== '#signal-lab') return;
    panel.open = true;
    panel.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.querySelector('.lab-domain').addEventListener('change', setDomain);
  selection.addEventListener('change', () => {
    previous[form.elements.domain.value] = selection.value;
    renderControls();
  });
  raiseRate.addEventListener('click', () => {
    const input = form.elements.sampleRate;
    input.value = raiseRate.dataset.rate;
    input.dispatchEvent(new Event('input'));
    input.focus({ preventScroll: true });
  });
  document.querySelector('.article-actions a[href="#signal-lab"]').addEventListener('click', () => {
    panel.open = true;
  });
  panel.addEventListener('toggle', queueRender);
  window.addEventListener('hashchange', openFromAnchor);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', queueRender);
  const observer = new ResizeObserver(queueRender);
  observer.observe(inputCanvas);
  observer.observe(outputCanvas);
  lab.hidden = false;
  setDomain();
  openFromAnchor();
}());
