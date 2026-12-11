document.addEventListener("DOMContentLoaded", () => {
  // 1. Top Reading Progress Bar
  const bar = document.createElement("div");
  bar.id = "mb-progress-bar";
  document.body.prepend(bar);

  // 2. Floating Back-to-Top Button
  const topBtn = document.createElement("button");
  topBtn.id = "mb-top-btn";
  topBtn.innerHTML = "&#8593;";
  topBtn.title = "Upar jaayein";
  document.body.appendChild(topBtn);

  topBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = percent + "%";

    if (scrollTop > 350) {
      topBtn.classList.add("show");
    } else {
      topBtn.classList.remove("show");
    }
  });

  // 3. Smooth Scroll Reveal for Sections & Cards
  const items = document.querySelectorAll("section, .card, .post-card, .article-card, .tool-card");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("mb-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  items.forEach((el) => {
    el.classList.add("mb-reveal");
    observer.observe(el);
  });
});
