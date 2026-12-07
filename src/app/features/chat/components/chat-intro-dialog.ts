export function openChatIntroDialog(onClose: () => void): HTMLDialogElement {
    let page = document;
    try {
        // The site embeds chat on the same origin. A native dialog in that
        // document covers the page and makes the site behind it inert.
        page = window.parent.document;
    } catch {
        // Standalone and externally embedded builds can use their own document.
    }

    const dialog = page.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'chat-intro-title');
    dialog.setAttribute('aria-describedby', 'chat-intro-description');
    dialog.style.cssText = 'box-sizing:border-box;width:min(440px,calc(100% - 32px));'
        + 'padding:24px;border:0;border-radius:16px;background:#fff;color:#0b1f3b;'
        + 'box-shadow:0 12px 40px #0b1f3b30;font:inherit;';

    const title = page.createElement('h2');
    title.id = 'chat-intro-title';
    title.textContent = 'Один чат — одна тема';
    title.style.cssText = 'margin:0 0 12px;font-size:20px;line-height:1.4;';

    const description = page.createElement('p');
    description.id = 'chat-intro-description';
    description.textContent = 'Опишите, что произошло, например при общении с ППС или ДПС. Для другой ситуации начните новый чат.';
    description.style.cssText = 'margin:0 0 20px;font-size:14px;line-height:1.6;';

    const button = page.createElement('button');
    button.type = 'button';
    button.textContent = 'Понятно';
    button.autofocus = true;
    button.style.cssText = 'width:100%;min-height:44px;padding:8px 16px;border:0;border-radius:8px;'
        + 'color:#fff;background:#0b1f3b;font:inherit;cursor:pointer;';
    const removeOnPageHide = () => dialog.remove();
    button.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        window.removeEventListener('pagehide', removeOnPageHide);
        onClose();
    }, { once: true });
    dialog.append(title, description, button);
    page.body.append(dialog);
    try {
        dialog.showModal();
    } catch (error) {
        dialog.remove();
        throw error;
    }
    window.addEventListener('pagehide', removeOnPageHide, { once: true });
    return dialog;
}
