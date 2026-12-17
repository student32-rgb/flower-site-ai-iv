/* «Показати більше рослин».
   Приховані рослини — <article class="card plant-extra" hidden> у #plants-grid.
   Поки прихованих немає, кнопка неактивна (aria-disabled) з підписом «Усі рослини показано». */
(function () {
  'use strict';

  var btn = document.getElementById('plants-more');
  var grid = document.getElementById('plants-grid');
  if (!btn || !grid) return;

  var label = btn.querySelector('span');
  var icon = btn.querySelector('svg');
  var STEP = 6;

  function hiddenItems() {
    return grid.querySelectorAll('.plant-extra[hidden]');
  }

  function update() {
    var done = hiddenItems().length === 0;
    btn.setAttribute('aria-disabled', done ? 'true' : 'false');
    label.textContent = done ? btn.dataset.labelDone : btn.dataset.labelMore;
    if (icon) icon.toggleAttribute('hidden', !done); // SVG has no .hidden property — set the attribute
  }

  btn.addEventListener('click', function () {
    if (btn.getAttribute('aria-disabled') === 'true') return;
    var items = hiddenItems();
    for (var i = 0; i < items.length && i < STEP; i++) items[i].hidden = false;
    update();
  });

  update();
})();
