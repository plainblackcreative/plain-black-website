(() => {
 'use strict';
 const dialog = document.querySelector('#reel-dialog');
 const video = dialog.querySelector('video');
 document.querySelectorAll('[data-open-reel]').forEach(button => button.addEventListener('click', () => { dialog.showModal(); }));
 dialog.querySelector('button').addEventListener('click', () => dialog.close());
 dialog.addEventListener('close', () => video.pause());
 dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
})();
