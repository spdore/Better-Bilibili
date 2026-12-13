(function () {
  'use strict';
  let dialog;
  globalThis.__BTR_WORK__ = () => {
    if (dialog) {
      dialog.close();
      return;
    }
    const title = document.title;
    dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', '项目进度表');
    dialog.style.cssText = 'position:fixed;inset:0;margin:0;border:0;padding:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:white';
    const frame = document.createElement('iframe');
    frame.title = '项目进度表';
    frame.style.cssText = 'display:block;border:0;width:100%;height:100%';
    frame.src = chrome.runtime.getURL('ui/work.html');
    const close = e => {
      if (e.source === frame.contentWindow && e.data === 'flow-work-close') dialog.close();
    };
    const pause = e => {
      if (e.target instanceof HTMLMediaElement) e.target.pause();
    };
    dialog.onclose = () => {
      removeEventListener('message', close);
      document.removeEventListener('play', pause, true);
      if (document.title === frame.title) document.title = title;
      dialog.remove();
      dialog = null;
      globalThis.__BTR_WORK__.open = false;
    };
    addEventListener('message', close);
    document.addEventListener('play', pause, true);
    dialog.append(frame);
    document.documentElement.append(dialog);
    document.title = frame.title;
    dialog.showModal();
    globalThis.__BTR_WORK__.open = true;
    frame.focus();
  };
})();
