"use strict";
const slug = new URLSearchParams(location.search).get("company");
const index = partnerProfiles.findIndex(profile => profile.slug === slug);
const article = document.querySelector("#profile");
if (index < 0) {
  article.innerHTML = "<h1>Профиль не найден</h1><p>Вернитесь к выбору партнёра в игре.</p>";
} else {
  const profile = partnerProfiles[index];
  const option = rounds[10].options[index];
  document.title = profile.name + " · Цифровой шторм";
  article.innerHTML = `
    <div class="eyebrow">Раунд 11 · ${profile.category}</div>
    <h1>${profile.name}</h1><p class="sub">${profile.summary}</p>
    <img class="profile-art" src="./${profile.photo}" alt="${profile.alt}">
    <section class="panel"><h2>Характеристики</h2>
      <dl class="profile-stats">${[["Стоимость подключения", option.cost + " ЛК"], ...profile.stats]
        .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
    </section>
    <div class="profile-tradeoffs">
      <section class="panel"><h2>Преимущество</h2><p>${profile.strength}</p></section>
      <section class="panel"><h2>Ограничение</h2><p>${profile.limitation}</p></section>
    </div>
    <section class="case-brief"><h2>${profile.when}</h2><p>${profile.benefit}</p>
      ${index < 3 ? "<p>При неудаче договора будущий бонус не начисляется.</p>" : ""}
    </section><a class="primary" href="./index.html#partners">Вернуться к выбору</a>`;
}
