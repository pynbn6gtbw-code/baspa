console.log("script.js подключен");

// ===== Данные: что печатаем — готово =====
// буква — первая буква номера заказа: Р-001, Ф-001, Б-001
const KINDS = {
  essay: { letter: "Р", name: "Реферат" },
  photo: { letter: "Ф", name: "Фото" },
  form: { letter: "Б", name: "Бланк" },
};

// ===== Заказы: номер по порядку у каждого вида — готово =====
const counters = { essay: 0, photo: 0, form: 0 };

function makeOrder(kind) {
  counters[kind] = counters[kind] + 1;
  const num = String(counters[kind]).padStart(3, "0");
  return { code: `${KINDS[kind].letter}-${num}`, kind: kind };
}

// ===== Состояние =====
const state = {
  queue: [], // очередь на печать: первый — в начале массива
  printed: [], // стек: напечатанные, последний — в конце массива
  actions: [], // стек: что сделали — для «Отменить»
  now: null, // что печатается сейчас
};

// ===== Элементы =====
const statsEl = document.querySelector("#stats");
const nowEl = document.querySelector("#now");
const nextEl = document.querySelector("#next");
const queueEl = document.querySelector("#queue");
const printedEl = document.querySelector("#printed");
const logBody = document.querySelector("#log");
const toast = document.querySelector("#toast");

// ===== Действия кнопок: заполним по шагам =====
const ACTION_NAMES = {
  add: "Добавить заказ",
  next: "Печатать следующий",
  repeat: "Повторить печать",
  undo: "Отменить",
  auto: "Автопечать",
  bench: "1000 заказов",
};
const ACTIONS = {};

function addOrder(kind) {
  const order = makeOrder(kind);
  state.queue.push(order);
  state.actions.push({ type: "add", order: order });
  console.log(`Добавили ${order.code}, в очереди: ${state.queue.length}`);
  render();
}

ACTIONS.add = addOrder;

function printNext() {
  if (state.queue.length === 0) {
    showToast("Очередь пуста");
    return;
  }

  const prevNow = state.now;
  const order = state.queue.shift();
  state.now = order;
  state.printed.push(order);
  state.actions.push({ type: "print", order: order, prevNow: prevNow });

  console.log(`Печать ${order.code}, в очереди: ${state.queue.length}`);
  render();
}

ACTIONS.next = printNext;

function repeatOrder() {
  if (state.printed.length === 0) {
    showToast("Еще печатать нечего");
    return;
  }

  const top = state.printed[state.printed.length - 1];
  showToast(`Еще раз: ${top.code}`);
  console.log(`Повторная печать ${top.code}`);
}

ACTIONS.repeat = repeatOrder;

function undoAction() {
  if (state.actions.length === 0) {
    showToast("Отменять нечего");
    return;
  }

  const last = state.actions.pop();

  if (last.type === "add") {
    const index = state.queue.indexOf(last.order);
    if (index !== -1) {
      state.queue.splice(index, 1);
    } else {
      state.queue.pop();
    }
    console.log(`Отменили заказ ${last.order.code}`);
  } else if (last.type === "print") {
    const order = state.printed.pop() || last.order;
    state.queue.unshift(order);
    state.now = last.prevNow;
    console.log(`Отменили печать ${order.code}`);
  }

  render();
}

ACTIONS.undo = undoAction;

function serveByShift(total = 1000) {
  const list = [];
  for (let i = 1; i <= total; i++) {
    list.push(i);
  }

  let steps = 0;
  while (list.length > 0) {
    list.shift();
    steps += list.length + 1;
  }
  return steps;
}

function serveByHead(total = 1000) {
  const list = [];
  for (let i = 1; i <= total; i++) {
    list.push(i);
  }

  let head = 0;
  let steps = 0;
  while (head < list.length) {
    head += 1;
    steps += 1;
  }
  return steps;
}

function runBench() {
  const shiftSteps = serveByShift(1000);
  const headSteps = serveByHead(1000);

  console.log(`1000 заказов: shift ${shiftSteps} шагов, head ${headSteps}`);
  if (logBody) {
    logBody.append(makeRow(["shift", "1000", String(shiftSteps)]));
    logBody.append(makeRow(["head", "1000", String(headSteps)]));
  }
}

ACTIONS.bench = runBench;

let autoTimer = null;

function stopAuto() {
  if (autoTimer !== null) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
}

function toggleAuto() {
  if (autoTimer !== null) {
    stopAuto();
    showToast("Автопечать выключена");
    return;
  }

  showToast("Автопечать: каждые 1,5 секунды");

  autoTimer = setInterval(() => {
    if (state.queue.length === 0) {
      stopAuto();
      showToast("Очередь пуста автопечать выключена");
      return;
    }
    printNext();
  }, 1500);
}

ACTIONS.auto = toggleAuto;

// ===== Вывод: табло, списки, строка замера, сообщение — готово =====
function makeItem(order) {
  const li = document.createElement("li");
  li.className = "order";
  li.textContent = order.code;
  const small = document.createElement("small");
  small.textContent = KINDS[order.kind].name;
  li.append(small);
  return li;
}

function fillList(listEl, orders, emptyText) {
  listEl.innerHTML = "";
  if (orders.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = emptyText;
    listEl.append(li);
    return;
  }
  orders.forEach((order) => listEl.append(makeItem(order)));
}

function render() {
  statsEl.textContent = `В очереди: ${state.queue.length}`;
  nowEl.textContent = state.now === null ? "—" : state.now.code;
  const first = state.queue[0];
  nextEl.textContent = first === undefined ? "Следующий: никого" : `Следующий: ${first.code}`;
  fillList(queueEl, state.queue, "пусто");
  const lastFive = [...state.printed].reverse().slice(0, 5);
  fillList(printedEl, lastFive, "еще ничего");
}

function makeRow(cells) {
  const tr = document.createElement("tr");
  cells.forEach((text) => {
    const td = document.createElement("td");
    td.textContent = text;
    tr.append(td);
  });
  return tr;
}

let toastTimer = 0;

function showToast(text) {
  toast.textContent = text;
  toast.classList.add("is-visible");
  console.log("Сообщение:", text);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2500);
}

// ===== Кнопки: действие — в data-action, вид — в data-kind =====
document.querySelector("#app").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-action]");
  if (btn === null) {
    return;
  }
  const action = btn.dataset.action;
  const handler = ACTIONS[action];
  if (handler === undefined) {
    showToast(`«${ACTION_NAMES[action]}» пока не написано`);
    return;
  }
  handler(btn.dataset.kind, btn);
});

// ===== Запуск =====
render();
