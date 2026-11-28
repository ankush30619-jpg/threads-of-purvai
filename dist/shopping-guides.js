const shoppingGuides = {
  "/occasion-edit": {
    name: "Shop by occasion", heading: "Dress for the invitation.",
    image: "look-evening", alt: "An evening look from the Purvai collection",
    intro: "Start with the setting. Each edit pairs a sample look with a second piece for a different temperature or dress code.",
    choices: [
      ["Civil ceremony","ivory-blazer","Choose a pale tailored jacket for the ceremony. Pair it with a fluid blouse to soften the neckline.","silk-blouse"],
      ["Dinner invitation","drape-dress","An asymmetric neckline brings the focus to the shoulder. Slip a wrap coat over it for the journey home.","camel-coat"],
      ["Working lunch","pinstripe-suit","A pinstripe two-piece works as a set or as separates. An ecru blouse gives the dark stripe a lighter frame.","silk-blouse"]
    ]
  },
  "/trouser-guide": {
    name: "Trouser cut guide", heading: "Find your trouser line.",
    image: "wide-trouser", alt: "High-waisted ink trousers with a wide leg",
    intro: "Use the line from knee to ankle to choose your cut. Compare the three shapes, then try the cut in the Atelier.",
    choices: [
      ["Straight","A similar width from knee to hem gives a clean vertical line. Try it with a softly fitted jacket.","Check that the hem just brushes your usual shoe."],
      ["Tapered","The leg narrows towards the ankle, bringing the shoe into view. It pairs well with a longer jacket.","Check that the calf has room when you sit."],
      ["Wide","More volume through the leg lets the fabric fall in deeper folds. A shorter jacket keeps the waist visible.","Check the length in the shoes you plan to wear."]
    ]
  },
  "/measurement-guide": {
    name: "How to measure", heading: "Take your measurements.",
    image: "edit-atelier", alt: "Tailoring from the Purvai atelier",
    intro: "Use a soft tape and work in centimetres over light clothing. Keep the tape level and snug enough to stay in place while you breathe.",
    choices: [
      ["Height","Stand barefoot against a wall. Mark the top of your head and measure from the floor."],
      ["Chest or bust","Pass the tape under your arms and around the fullest part of your chest. Check in a mirror that it stays level across your back."],
      ["Waist","Bend gently to one side to find your natural waist crease. Stand upright and measure around that point."],
      ["Hip","Stand with feet together. Measure around the fullest part of your hips and seat, checking from the side."],
      ["Inseam","Lay a well-fitting pair of trousers flat. Follow the inside seam from the crotch seam to the hem."]
    ]
  }
};

customElements.define("purvai-guide-carousel", class extends HTMLElement {
  connectedCallback() {
    const guides = Object.entries(shoppingGuides);
    let index = 0;
    let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.innerHTML = `<section class="guide-banner guide-carousel" aria-label="Shopping guides" aria-roledescription="carousel">
      <div class="guide-track">${guides.map(([path,g],i)=>`<div class="guide-frame" aria-hidden="${i !== 0}" ${i ? "inert" : ""}>
        ${imageTag(g.image,g.alt)}<div class="guide-banner-copy"><small>${g.name}</small><h2>${g.heading}</h2>
        <a href="#${path}">${g.name} →</a></div></div>`).join("")}</div>
      <div class="guide-pager"><button type="button" aria-label="Previous guide">←</button><span>1 / ${guides.length}</span><button type="button" aria-label="Next guide">→</button><button type="button" data-play></button></div>
    </section>`;
    const track = this.querySelector(".guide-track");
    const [prev,next,play] = this.querySelectorAll("button");
    const move = direction => {
      index = (index + direction + guides.length) % guides.length;
      track.style.transform = `translateX(-${index*100}%)`;
      Array.from(track.children).forEach((frame,i)=>{
        frame.inert = i !== index;
        frame.setAttribute("aria-hidden",String(frame.inert));
      });
      this.querySelector(".guide-pager span").textContent = `${index+1} / ${guides.length}`;
    };
    const refresh = () => {play.textContent = playing ? "Pause" : "Play";};
    const manual = direction => {playing=false;refresh();move(direction)};
    prev.onclick=()=>manual(-1);
    next.onclick=()=>manual(1);
    play.onclick=()=>{playing=!playing;refresh()};
    refresh();
    this.observer = new IntersectionObserver(([entry])=>{this.inView=entry.isIntersecting});
    this.observer.observe(this);
    this.timer=setInterval(()=>{
      if(playing && this.inView && !document.hidden && !this.querySelector(".guide-frame:focus-within")) move(1);
    },5500);
  }
  disconnectedCallback(){clearInterval(this.timer);this.observer?.disconnect();}
});

function guideBody(path, guide) {
  if (path === "/occasion-edit") return `<div class="occasion-grid">${guide.choices.map(([occasion,id,note,pair]) => {
    const product = getProduct(id), companion = getProduct(pair);
    return `<article>${imageTag(id, product.name)}<h2>${occasion}</h2><p>${note}</p><a href="#/product/${id}">${product.name} →</a><a href="#/product/${pair}">Pair with ${companion.name} →</a></article>`;
  }).join("")}</div>`;
  if (path === "/trouser-guide") return `<div class="cut-comparison">${guide.choices.map(([cut,description,tip]) =>
    `<article><h2>${cut}</h2><p>${description}</p><p>${tip}</p><a href="#/design/trousers?cut=${cut}">Try ${cut.toLowerCase()} in the designer →</a></article>`).join("")}</div>`;
  return `<section class="measure-steps"><h2>Five measurements</h2>${guide.choices.map(([label,how],i)=>`<details ${i===0?"open":""}><summary>${label}</summary><p>${how}</p></details>`).join("")}<div><a href="#/design/suit">Open the suit designer →</a><a href="#/size-guide">See the EU size chart →</a></div></section>`;
}

function shoppingGuidePage(path) {
  const guide=shoppingGuides[path];
  return `<div class="shopping-guide"><header><div>${breadcrumbs([[guide.name,""]])}<h1>${guide.heading}</h1><p>${guide.intro}</p></div>${imageTag(guide.image,guide.alt)}</header>${guideBody(path,guide)}</div>`;
}
