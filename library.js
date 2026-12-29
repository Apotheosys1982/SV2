// The manifest owns ordering and identifiers. The lesson owns every media pair.
function showPhoto(node, url, drawing, label) {
  const photo = new Image();
  node.setAttribute("aria-label", label + ". Open Focus Mode.");
  photo.onerror = () => {
    node.style.backgroundImage = 'url("' + drawing + '")';
    node.classList.add("drawing");
    node.setAttribute("aria-label", label + ". Photo unavailable. Open the worksheet illustration.");
  };
  node.style.backgroundImage = 'url("' + url + '")';
  photo.src = url;
}

async function showLibrary(manifest, stored, missing) {
  const home = document.getElementById("home");
  const lessons = await Promise.all(manifest.lessons.map(async entry => {
    try {
      const response = await fetch(entry.file);
      if (!response.ok) throw Error();
      return {...entry, ...await response.json()};
    } catch { return entry; }
  }));
  document.dispatchEvent(new CustomEvent("guide-sources", {detail:lessons}));
  const last = lessons.find(l => l.id === stored);
  home.innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">Field guides &nbsp; / &nbsp; Grades 2–4</div>
        <h1>Explore the world.<br>Understand how<br>it works.</h1>
        <a class="action" id="begin"></a>
        <a href="#library">All lessons ↓</a>
      </div>
      <figure><img alt=""><figcaption></figcaption></figure>
    </div>
    <section id="library" aria-label="Lesson library">
      <div class="library-head"><h2>Lesson library</h2>
        <input type="search" placeholder="Search lessons" aria-label="Search lessons">
      </div>
      <div class="subjects" role="group" aria-label="Filter by subject"></div>
      <p role="status"></p><div class="collection"></div>
    </section>`;
  const link = lesson => "?lesson=" + encodeURIComponent(lesson.id);
  const title = lesson => lesson.meta?.title || lesson.label;
  const start = last || lessons[0];
  const begin = home.querySelector("#begin");
  begin.href = link(start);
  begin.textContent = (last ? "Continue " : "Start with ") + title(start) + " →";
  const subject = lesson => manifest.subjects.find(s => s.id === lesson.subjectId);
  function image(img, lesson, width) {
    if (!lesson.hero) { img.hidden = true; return; }
    img.onerror = () => { img.onerror = null; img.src = lesson.hero.printImage; img.className = "drawing"; };
    img.src = lesson.hero.screenImage.replace(/w=\d+/, "w=" + width);
  }
  image(home.querySelector("figure img"), start, 1200);
  home.querySelector("figcaption").textContent = subject(start).label + "  /  " + title(start);
  if (missing) home.insertAdjacentHTML("afterbegin","<p role='alert'>That lesson wasn’t found. Choose one below.</p>");
  const search = home.querySelector("input");
  const status = home.querySelector("[role=status]");
  const grid = home.querySelector(".collection");
  let filter = "";
  const filters = [{id:"",label:"All"}, ...manifest.subjects];
  const buttons = filters.map(({id,label,description}) => {
    const button = document.createElement("button");
    button.textContent = label + " · " + lessons.filter(l => !id || l.subjectId === id).length;
    button.onclick = () => { filter = id; update(); };
    home.querySelector(".subjects").append(button);
    return button;
  });
  const cards = lessons.map(lesson => {
    const card = document.createElement("a");
    card.href = link(lesson);
    card.innerHTML = '<img loading="lazy" alt=""><div class="eyebrow"></div><h3></h3>';
    image(card.firstChild, lesson, 600);
    card.querySelector("div").textContent = subject(lesson).label + "   /   " + lesson.label.split(" — ")[0];
    card.querySelector("h3").textContent = title(lesson);
    grid.append(card);
    return card;
  });
  function update() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    buttons.forEach((b,i) => b.setAttribute("aria-pressed", filters[i].id === filter));
    lessons.forEach((l,i) => {
      const text = [subject(l).label,l.label,l.meta?.title,...(l.sections || []).map(s => s.title)].join(" ").toLowerCase();
      cards[i].hidden = !!(filter && filter !== l.subjectId) || !words.every(w => text.includes(w));
    });
    status.textContent = cards.some(c => !c.hidden)
      ? filters.find(s => s.id === filter).description || ""
      : "No lessons found. Try another word or choose All.";
  }
  search.oninput = update;
  update();
  home.hidden = false;
  document.getElementById("loading").hidden = true;
  document.body.classList.add("library");
  if (location.hash === "#library") home.querySelector("#library").scrollIntoView();
}
