function button(page, title, secondary = false) {
  return `<button type="button" class="btn${secondary ? ' secondary' : ''}" data-page="${page}">${title}</button>`;
}
function head(kicker, title, description) {
  return `<header class="page-head"><div class="eyebrow muted">${kicker}</div><h1>${title}</h1><p class="muted">${description}</p></header>`;
}
function card(page, icon, title, description, badge = '') {
  return `<button type="button" class="card" data-page="${page}"><span class="card-top"><span class="tile" aria-hidden="true">${icon}</span>${badge ? `<span class="badge done">${badge}</span>` : ''}</span><h3>${title}</h3><p>${description}</p></button>`;
}

export { button, card, head };
