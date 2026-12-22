"""Рисует графики для отчёта из results/*.json -> ../docs/screenshots/chart-*.png
Запуск: python make_charts.py  (нужен matplotlib)
"""
import json
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker

OUT = "../docs/screenshots"
BEFORE, AFTER = "#f47230", "#257de0"  # исходная / оптимизированная
INK, MUTED, GRID = "#191919", "#666666", "#e6e6e6"
plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 11, "axes.edgecolor": GRID,
    "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": INK,
    "axes.spines.top": False, "axes.spines.right": False,
})


def load(name):
    with open(f"results/{name}.json", encoding="utf-8") as f:
        return json.load(f)


def save(fig, name):
    fig.savefig(f"{OUT}/{name}.png", dpi=160, bbox_inches="tight", facecolor="white")
    plt.close(fig)


# 1. Время отклика: до и после ------------------------------------------------
rt = load("runtime")["versions"]
i, o = rt["initial"]["median"], rt["optimized"]["median"]
items = [
    ("Первый рендер таблицы", "tableRenderMs"),
    ("Клик по строке", "selectRowMs"),
    ("Ввод символа в поиск", "typingMs"),
    ("Фильтр по факультету", "filterMs"),
    ("Сортировка по GPA", "sortMs"),
]
fig, ax = plt.subplots(figsize=(9, 4.6))
h = 0.36
for k, (label, key) in enumerate(items):
    y = len(items) - 1 - k
    ax.barh(y + h / 2, i[key], h - 0.04, color=BEFORE, label="Исходная" if k == 0 else None)
    ax.barh(y - h / 2, o[key], h - 0.04, color=AFTER, label="Оптимизированная" if k == 0 else None)
    ax.text(i[key] + 12, y + h / 2, f"{i[key]:,.0f} мс".replace(",", " "), va="center", color=INK, fontsize=10)
    ax.text(o[key] + 12, y - h / 2, f"{o[key]:,.1f} мс".replace(".", ","), va="center", color=INK, fontsize=10)
ax.set_yticks(range(len(items)))
ax.set_yticklabels([label for label, _ in reversed(items)])
ax.set_xlabel("мс, медиана 5 прогонов (меньше — лучше)")
ax.set_xlim(0, max(i[key] for _, key in items) * 1.18)
ax.xaxis.grid(True, color=GRID)
ax.set_axisbelow(True)
ax.tick_params(axis="y", length=0)
ax.legend(loc="lower right", frameon=False)
ax.set_title("Отклик интерфейса стал быстрее в 21–116 раз", loc="left", color=INK, fontweight="bold")
save(fig, "chart-latency")

# 2. Пошаговый вклад техник ---------------------------------------------------
ab = load("ablation")["stages"]
labels = ["Исходная", "+ useMemo,\nuseCallback", "+ React\n.memo", "+ виртуали-\nзация", "+ рейтинг\nO(n log n)"]
fig, (left, right) = plt.subplots(1, 2, figsize=(12, 4.4), gridspec_kw={"wspace": 0.28})
x = list(range(len(ab)))


def draw(ax, key, color, name, offset, other=None):
    ys = [s[key] for s in ab]
    ax.plot(x, ys, color=color, linewidth=2, marker="o", markersize=7, markeredgecolor="white", markeredgewidth=2, label=name)
    for xi, yi in zip(x, ys):
        dy = offset
        if other:  # подпись верхней линии — над точкой, нижней — под точкой
            dy = 9 if yi >= ab[xi][other] else -16
        ax.annotate(f"{yi:,.0f}".replace(",", " "), (xi, yi), textcoords="offset points", xytext=(0, dy),
                    ha="center", fontsize=9, color=INK)


draw(left, "tableRenderMs", "#257de0", "Первый рендер таблицы", 9)
left.set_ylim(0, max(s["tableRenderMs"] for s in ab) * 1.15)
left.set_title("Первый рендер таблицы, мс", loc="left", color=INK, fontsize=11, fontweight="bold")
draw(right, "selectRowMs", "#f47230", "Клик по строке", 0, other="typingMs")
draw(right, "typingMs", "#00b894", "Ввод символа в поиск", 0, other="selectRowMs")
right.set_yscale("log")
right.set_ylim(3, 1500)
right.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{v:,.0f}".replace(",", " ")))
right.set_title("Взаимодействия, мс (логарифмическая шкала)", loc="left", color=INK, fontsize=11, fontweight="bold")
right.legend(frameon=False, loc="upper right", fontsize=9.5)
for ax in (left, right):
    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=9)
    ax.yaxis.grid(True, color=GRID)
    ax.set_axisbelow(True)
fig.suptitle("Вклад каждой техники (оптимизации добавлялись по одной; медиана 3 прогонов)", x=0.08, ha="left",
             color=INK, fontweight="bold", y=1.02)
save(fig, "chart-ablation")

# 3. Бандлы: что загружается сразу, а что позже ------------------------------
bundles = load("bundles")
fig, ax = plt.subplots(figsize=(9, 2.8))
names = ["Оптимизированная", "Исходная"]
data = [bundles[1], bundles[0]]
for y, b in enumerate(data):
    start = b["initialJs"]["raw"] / 1024
    later = (b["totalJs"]["raw"] - b["initialJs"]["raw"]) / 1024
    ax.barh(y, start, color=AFTER if y == 0 else BEFORE, height=0.55)
    ax.barh(y, later, left=start + 6, color="#d9d9d9", height=0.55)
    ax.text(start / 2, y, f"сразу\n{start:,.0f} КБ".replace(",", " "), ha="center", va="center", color="white", fontsize=10, fontweight="bold")
    ax.text(start + 6 + later / 2, y, f"по требованию: {later:,.0f} КБ".replace(",", " "), ha="center", va="center", color=INK, fontsize=10)
ax.set_yticks([0, 1])
ax.set_yticklabels(names)
ax.set_xlabel("КБ JavaScript без сжатия")
ax.tick_params(axis="y", length=0)
ax.set_title("JS при открытии страницы: 1 042 КБ → 207 КБ", loc="left", color=INK, fontweight="bold")
save(fig, "chart-bundles")

# 4. Профиль CPU клика по строке ----------------------------------------------
cpu = load("cpu-profile")
GROUPS = [
    ("Расчёт GPA и рейтинга", ["Расчёт GPA и рейтинга (addGpaAndRank)"], "#257de0"),
    ("React и рендер компонентов", ["React: служебная работа и изменение DOM", "Рендер строк StudentRow", "Рендер остальных компонентов"], "#f47230"),
    ("Браузер: стили и раскладка", ["Браузер: стили, раскладка, отрисовка"], "#00b894"),
    ("Прочее (сборка мусора, фильтры)", ["Сборка мусора", "Фильтр и сортировка", "Сводная статистика", "Генерация данных"], "#9c9c9c"),
]
fig, axes = plt.subplots(1, 2, figsize=(10, 2.9), gridspec_kw={"wspace": 0.35})
for ax, scenario, title in zip(axes, ["load", "click"], ["Загрузка страницы", "Клик по строке"]):
    for y, version in enumerate(["optimized", "initial"]):
        g = cpu[version][scenario]["groups"]
        left = 0
        for gname, keys, color in GROUPS:
            ms = sum(g.get(k, 0) for k in keys)
            if ms <= 0:
                continue
            ax.barh(y, ms, left=left, color=color, height=0.55, edgecolor="white", linewidth=1.5,
                    label=gname if (y == 1 and scenario == "load") else None)
            left += ms
        ax.text(left + 15, y, f"{left:,.0f} мс".replace(",", " "), va="center", fontsize=10, color=INK)
    ax.set_yticks([0, 1])
    ax.set_yticklabels(["Оптим.", "Исходная"])
    ax.tick_params(axis="y", length=0)
    ax.set_xlim(0, max(cpu["initial"][scenario]["totalMs"], 1) * 1.25)
    ax.set_title(title, loc="left", color=INK, fontsize=11, fontweight="bold")
    ax.set_xlabel("мс CPU (с профайлером)")
fig.legend(loc="lower center", ncol=4, frameon=False, bbox_to_anchor=(0.5, -0.18), fontsize=9.5)
save(fig, "chart-cpu-profile")
print("ok")
