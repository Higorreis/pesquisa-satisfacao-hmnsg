const FORM_ACTION = "https://api.web3forms.com/submit";
const ACCESS_KEY = "7a8c73f5-a46f-4c82-8e35-2834324a9e4f";

const SCALE = ["Ruim", "Regular", "Bom", "Ótimo"];
const TONE = {
  Ruim: "tone-ruim",
  Regular: "tone-regular",
  Bom: "tone-bom",
  Ótimo: "tone-otimo",
};

const CHOICES = [
  {
    id: "setor",
    label: "Setor",
    options: [
      "Clínica Médica",
      "Centro de Parto",
      "Centro Cirúrgico",
      "Pediatria",
      "Neonatologia",
      "Oftalmologia",
      "Convênios",
      "USG",
      "Recepção Convênios",
      "Recepção Geral",
      "Tesouraria",
      "Raio-x",
      "Laboratório",
      "Administração",
      "TI",
      "Outros",
    ],
  },
  { id: "opiniao", label: "Opinião sobre os serviços", options: SCALE },
  {
    id: "tempo",
    label: "Tempo para ser atendido",
    options: ["Até meia hora", "Até 1 hora", "Mais de 1 hora"],
  },
  { id: "recepcao", label: "Atendimento da recepção", options: SCALE },
  { id: "alimentacao", label: "Alimentação", options: SCALE },
  { id: "enfermagem", label: "Atendimento da enfermagem", options: SCALE },
  { id: "medico", label: "Atendimento médico", options: SCALE },
  { id: "limpeza", label: "Limpeza do hospital", options: SCALE },
  { id: "agilidade", label: "Agilidade do atendimento", options: SCALE },
  { id: "atencao", label: "Atenção e respeito da equipe", options: SCALE },
  { id: "clareza", label: "Clareza das informações", options: SCALE },
  { id: "privacidade", label: "Privacidade no atendimento", options: SCALE },
  { id: "conforto", label: "Conforto do local", options: SCALE },
  { id: "sinalizacao", label: "Facilidade para encontrar o setor", options: SCALE },
  { id: "orientacoes", label: "Orientações ao final do atendimento", options: SCALE },
  { id: "recomenda", label: "Recomendaria os serviços", options: ["Sim", "Não"] },
];

const STEPS = document.querySelectorAll("[data-step]");
const TOTAL = STEPS.length;
let step = 0;

const backButton = document.getElementById("back");
const nextButton = document.getElementById("next");
const progressBar = document.getElementById("progress-bar");
const stepLabel = document.getElementById("step-label");
const survey = document.getElementById("survey");
const thanks = document.getElementById("thanks");

function renderChoices() {
  CHOICES.forEach((question) => {
    const host = document.getElementById(question.id);
    host.innerHTML = question.options
      .map((option) => {
        const tone = TONE[option] ? ` ${TONE[option]}` : "";
        return `<label class="option${tone}"><input type="radio" name="${question.id}" value="${option}" /><span>${option}</span></label>`;
      })
      .join("");
  });
}

function showError(section, message) {
  const error = section.querySelector("[data-error]");
  if (!error) return;
  error.hidden = !message;
  error.textContent = message || "";
}

function digits(value) {
  return (value.match(/\d/g) || []).length;
}

function validate(section) {
  const index = Number(section.dataset.step);
  if (index === 0) {
    const nome = survey.nome.value.trim();
    const telefone = survey.telefone.value.trim();
    if (nome.length < 2) {
      showError(section, "Informe o nome.");
      survey.nome.focus();
      return false;
    }
    if (digits(telefone) < 8) {
      showError(section, "Informe um telefone com DDD.");
      survey.telefone.focus();
      return false;
    }
  }

  const choiceId = section.dataset.choice;
  if (choiceId) {
    const picked = section.querySelector(`input[name="${choiceId}"]:checked`);
    if (!picked) {
      showError(section, "Escolha uma opção para continuar.");
      return false;
    }
  }

  showError(section, "");
  return true;
}

function updateChrome() {
  STEPS.forEach((section) => {
    section.hidden = Number(section.dataset.step) !== step;
  });
  backButton.hidden = step === 0;
  nextButton.textContent = step === TOTAL - 1 ? "Enviar pesquisa" : "Continuar";
  progressBar.style.width = `${((step + 1) / TOTAL) * 100}%`;
  stepLabel.textContent = `Pergunta ${step + 1} de ${TOTAL}`;
  const heading = STEPS[step].querySelector("h2");
  if (heading) heading.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function selected(id) {
  const picked = survey.querySelector(`input[name="${id}"]:checked`);
  return picked ? picked.value : "";
}

function answers() {
  const data = {
    access_key: ACCESS_KEY,
    subject: "Pesquisa de Satisfação HMNSG",
    from_name: "Pesquisa HMNSG",
    botcheck: "",
    Nome: survey.nome.value.trim(),
    Telefone: survey.telefone.value.trim(),
  };
  CHOICES.forEach((question) => {
    data[question.label] = selected(question.id);
  });
  data["Sugestões"] = survey.sugestoes.value.trim() || "Sem sugestão";
  return data;
}

async function send(data) {
  try {
    const response = await fetch(FORM_ACTION, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) return false;
    const result = await response.json();
    return result.success === true || result.success === "true";
  } catch {
    return false;
  }
}

function finish() {
  survey.hidden = true;
  document.querySelector(".top .progress").hidden = true;
  stepLabel.hidden = true;
  thanks.hidden = false;
  thanks.querySelector("h2").focus();
}

survey.addEventListener("input", () => {
  showError(STEPS[step], "");
});

nextButton.addEventListener("click", async () => {
  const section = STEPS[step];
  if (!validate(section)) return;
  if (step < TOTAL - 1) {
    step += 1;
    updateChrome();
    return;
  }
  if (!navigator.onLine) {
    showError(section, "Sem internet. Conecte o aparelho e tente enviar de novo.");
    return;
  }
  nextButton.disabled = true;
  nextButton.textContent = "Enviando...";
  const sent = await send(answers());
  if (!sent) {
    nextButton.disabled = false;
    nextButton.textContent = "Enviar pesquisa";
    showError(section, "Não foi possível enviar. Tente de novo em instantes.");
    return;
  }
  finish();
});

backButton.addEventListener("click", () => {
  if (step === 0) return;
  step -= 1;
  updateChrome();
});

document.getElementById("again").addEventListener("click", () => {
  survey.reset();
  step = 0;
  nextButton.disabled = false;
  survey.hidden = false;
  thanks.hidden = true;
  document.querySelector(".top .progress").hidden = false;
  stepLabel.hidden = false;
  updateChrome();
});

STEPS.forEach((section) => {
  const heading = section.querySelector("h2");
  if (heading) heading.tabIndex = -1;
});

function showLogo() {
  const logo = document.getElementById("logo");
  const files = ["logo.svg", "logo.png", "logo.webp", "logo.jpg", "logo.jpeg"];
  const probe = (index) => {
    if (index >= files.length) return;
    const image = new Image();
    image.onload = () => {
      logo.src = files[index];
      logo.hidden = false;
    };
    image.onerror = () => probe(index + 1);
    image.src = files[index];
  };
  probe(0);
}

document.getElementById("setor-busca").addEventListener("input", (event) => {
  const query = event.target.value.trim().toLocaleLowerCase("pt-BR");
  const options = document.querySelectorAll("#setor .option");
  let visible = 0;
  options.forEach((option) => {
    const match = option.textContent.toLocaleLowerCase("pt-BR").includes(query);
    option.hidden = !match;
    if (match) visible += 1;
  });
  document.getElementById("setor-vazio").hidden = visible > 0;
});

renderChoices();
showLogo();
updateChrome();
