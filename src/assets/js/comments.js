'use strict';

(function () {
  const config = window.RENFF_COMMENTS;
  const pageSize = 30;
  const nicknameKey = 'renff-feedback-nickname';
  let rememberedNickname = '';

  function getNickname() {
    try {
      return (localStorage.getItem(nicknameKey) || rememberedNickname).trim();
    } catch {
      return rememberedNickname;
    }
  }

  function rememberNickname(nickname) {
    rememberedNickname = nickname;

    try {
      localStorage.setItem(nicknameKey, nickname);
    } catch {
      // Storage restrictions still allow continued use on the current page.
    }
  }

  const formatTime = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text || '';
    return node;
  }

  async function request(functionName, body) {
    const response = await fetch(config.url.replace(/\/$/, '') + '/rest/v1/rpc/' + functionName, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: config.key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      const error = new Error('Comment request failed');
      error.status = response.status;
      throw error;
    }

    return response.json();
  }

  function initialize(section) {
    section.classList.add('feedback');
    const status = element('p', 'feedback-status');
    status.setAttribute('role', 'status');
    section.appendChild(status);

    if (!config?.url || !config?.key) {
      status.textContent = '留言服务暂未开放。';
      return;
    }

    const thread = section.dataset.feedbackThread;
    const form = element('form', 'feedback-form');
    form.innerHTML = [
      '<textarea name="body" aria-label="写下留言" placeholder="写下你想说的话…" rows="4" maxlength="1800" required></textarea>',
      '<p class="feedback-reply" hidden><span></span><button type="button">取消回复</button></p>',
      '<button class="site-action" type="submit">发布</button>'
    ].join('');
    const dialog = element('dialog', 'feedback-contact');
    const titleId = 'feedback-contact-title';
    dialog.setAttribute('aria-labelledby', titleId);
    dialog.innerHTML = [
      '<form method="dialog">',
      '<button class="feedback-close" type="submit" value="skip" formnovalidate aria-label="关闭窗口">×</button>',
      '<h3 id="' + titleId + '">第一次留言</h3>',
      '<label>用户名 <small>必填</small><input name="nickname" type="text" maxlength="40" autocomplete="nickname" required autofocus></label>',
      '<label>联系方式 <small>选填</small><input name="contact" maxlength="160" autocomplete="off" placeholder="邮箱等"></label>',
      '<p>用户名随留言公开。联系方式只给站主，用来回复你。</p>',
      '<div class="feedback-contact-actions">',
      '<button class="site-action" value="skip">跳过并发布</button>',
      '<button class="site-action" value="send">发布</button>',
      '</div></form>'
    ].join('');
    const list = element('ol', 'feedback-list');
    const more = element('button', 'site-action feedback-more', '加载更多');
    more.type = 'button';
    more.hidden = true;

    section.append(form, list, more, dialog);
    const reply = form.querySelector('.feedback-reply');
    const submit = form.querySelector('[type="submit"]');
    let target = null;
    let cursor = null;
    let loading = false;

    function setReply(message) {
      target = message;
      reply.hidden = !message;
      reply.querySelector('span').textContent = message ? '回复 @' + message.nickname : '';
    }

    function addMessage(message, prepend) {
      const id = 'message-' + message.id;

      if (list.querySelector('#' + id)) {
        return;
      }

      const item = element('li', 'feedback-message');
      item.id = id;
      const header = element('div', 'feedback-message-header');
      const author = element('strong', '', message.nickname);
      const time = element('time', '', formatTime.format(new Date(message.published_at)));
      time.dateTime = message.published_at;
      header.append(author, time);

      if (message.reply_to) {
        const replyTo = element('p', 'feedback-reply-to', '回复 @' + message.reply_to);
        header.appendChild(replyTo);
      }

      const content = element('p', 'feedback-body', message.body);
      const button = element('button', 'feedback-reply-button', '回复');
      button.type = 'button';
      button.setAttribute('aria-label', '回复 ' + message.nickname);
      button.addEventListener('click', function () {
        setReply(message);
        form.elements.body.focus();
      });
      item.append(header, content, button);
      if (prepend) {
        list.prepend(item);
      } else {
        list.appendChild(item);
      }
    }

    async function load() {
      if (loading) {
        return;
      }

      loading = true;
      more.disabled = true;
      status.textContent = list.children.length ? '' : '正在读取留言…';

      try {
        const result = await request('renff_list_messages', { p_thread: thread, p_before: cursor });
        const messages = result.slice(0, pageSize);
        messages.forEach(function (message) { addMessage(message, false); });
        cursor = messages.at(-1)?.id ?? cursor;
        more.textContent = '加载更多';
        more.hidden = result.length <= pageSize;
        status.textContent = list.children.length ? '' : '还没有留言。';
      } catch {
        more.textContent = '重新加载';
        more.hidden = false;
        status.textContent = '暂时读不到留言，可以稍后重试。';
      } finally {
        loading = false;
        more.disabled = false;
      }
    }

    more.addEventListener('click', load);
    reply.querySelector('button').addEventListener('click', function () {
      setReply(null);
      form.elements.body.focus();
    });

    const identity = dialog.querySelector('form').elements;

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.elements.body.value.trim()) {
        status.textContent = '请先写下留言。';
        form.elements.body.focus();
        return;
      }

      const nickname = getNickname();
      if (nickname) {
        publish(nickname, '');
      } else {
        dialog.returnValue = '';
        dialog.showModal();
      }
    });

    dialog.addEventListener('close', function () {
      const nickname = identity.nickname.value.trim();
      if (!nickname) {
        status.textContent = '填写用户名后就可以发布，留言内容已保留。';
        return;
      }

      const contact = dialog.returnValue === 'send' ? identity.contact.value.trim() : '';
      identity.contact.value = '';
      publish(nickname, contact);
    });

    async function publish(nickname, contact) {
      if (submit.disabled) return;

      submit.disabled = true;
      status.textContent = '正在发布…';

      try {
        const [message] = await request('renff_post_message', {
          p_thread: thread,
          p_nickname: nickname,
          p_body: form.elements.body.value.trim(),
          p_parent_id: target?.id ?? null,
          p_contact: contact || null
        });
        rememberNickname(nickname);
        addMessage(message, true);
        form.elements.body.value = '';
        setReply(null);
        status.textContent = '已发布。';
      } catch (error) {
        const messages = {
          404: '原留言已删除，可以取消回复后重新发布。',
          409: '这条留言已经发过了，请查看下方列表。',
          429: '刚才发布的留言较多，请稍后再试。'
        };
        status.textContent = messages[error.status] || '留言暂时没有发出去，内容已保留，可以重试。';
      } finally {
        submit.disabled = false;
      }
    }

    const observer = new IntersectionObserver(function (entries) {
      if (entries.some(function (entry) { return entry.isIntersecting; })) {
        observer.disconnect();
        load();
      }
    });
    observer.observe(section);
  }

  document.querySelectorAll('[data-feedback-thread]').forEach(initialize);
}());
