export function wizardTitle(language, step, total) {
  return language === "en"
    ? `Fakemon Wizard · Step ${step}/${total}`
    : `Fakemon Wizard · Paso ${step}/${total}`;
}

export function renderProgress(current, total, language) {
  return `
    <div class="fakemon-wizard__progress">

      <span>
        ${language === "en" ? `Step ${current} of ${total}` : `Paso ${current} de ${total}`}
      </span>

      <div>
        ${Array.from(
          {
            length: total,
          },
          (_, index) => `
              <i
                class="${index < current ? "is-active" : ""}"
                aria-hidden="true"
              ></i>
            `,
        ).join("")}
      </div>

    </div>
  `;
}
