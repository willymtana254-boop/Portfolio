const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("open");
        navToggle.setAttribute("aria-expanded", String(isOpen));
        navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });

    navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            navLinks.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
            navToggle.setAttribute("aria-label", "Open menu");
        });
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && navLinks.classList.contains("open")) {
            navLinks.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
            navToggle.setAttribute("aria-label", "Open menu");
            navToggle.focus();
        }
    });
}

const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    revealItems.forEach((item) => observer.observe(item));
} else {
    revealItems.forEach((item) => item.classList.add("visible"));
}

// Keep the footer year current
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Highlight the nav link for the section currently in view
const sectionLinks = document.querySelectorAll('.nav-links a[href^="#"]:not(.nav-cta)');
if ("IntersectionObserver" in window && sectionLinks.length) {
    const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            sectionLinks.forEach((link) => {
                link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
            });
        });
    }, { rootMargin: "-45% 0px -50% 0px" });

    sectionLinks.forEach((link) => {
        const target = document.querySelector(link.getAttribute("href"));
        if (target) spy.observe(target);
    });
}

const repoGrid = document.getElementById("repo-grid");
const repoStatus = document.getElementById("repo-status");
const repoSearch = document.getElementById("repo-search");
const repoLanguage = document.getElementById("repo-language");
const repoCount = document.getElementById("repo-count");
let repositories = [];

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function createRepositoryCard(repository) {
    const card = createElement("article", "repo-card");
    const top = createElement("div", "repo-card-top");
    const language = createElement("span", "repo-language", repository.language || "Project");
    const updated = createElement("time", "repo-updated");
    updated.dateTime = repository.updated_at;
    updated.textContent = `Updated ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(repository.updated_at))}`;

    const title = createElement("h3");
    const titleLink = createElement("a", "", repository.name);
    titleLink.href = repository.html_url;
    titleLink.target = "_blank";
    titleLink.rel = "noopener noreferrer";
    title.append(titleLink);

    const description = createElement(
        "p",
        "repo-description",
        repository.description || "Explore the source code, project details, and updates on GitHub."
    );

    const footer = createElement("div", "repo-card-footer");
    const stars = createElement("span", "repo-stars", `★ ${new Intl.NumberFormat().format(repository.stargazers_count)}`);
    const viewLink = createElement("a", "repo-link", "View project ↗");
    viewLink.href = repository.html_url;
    viewLink.target = "_blank";
    viewLink.rel = "noopener noreferrer";
    viewLink.setAttribute("aria-label", `View ${repository.name} on GitHub`);

    top.append(language, updated);
    footer.append(stars, viewLink);
    card.append(top, title, description, footer);
    return card;
}

function renderRepositories() {
    if (!repoGrid || !repoStatus) return;

    const query = repoSearch ? repoSearch.value.trim().toLowerCase() : "";
    const selectedLanguage = repoLanguage ? repoLanguage.value : "";
    const visibleRepositories = repositories.filter((repository) => {
        const searchableText = `${repository.name} ${repository.description || ""} ${repository.language || ""}`.toLowerCase();
        return searchableText.includes(query) && (!selectedLanguage || repository.language === selectedLanguage);
    });

    repoGrid.replaceChildren();
    if (visibleRepositories.length) {
        visibleRepositories.forEach((repository) => repoGrid.append(createRepositoryCard(repository)));
        repoStatus.textContent = `Showing ${visibleRepositories.length} of ${repositories.length} public repositories`;
    } else {
        repoGrid.append(createElement("p", "repo-empty", "No projects match that search. Try a different name or language."));
        repoStatus.textContent = `Showing 0 of ${repositories.length} public repositories`;
    }
}

async function loadRepositories() {
    if (!repoGrid || !repoStatus) return;

    try {
        const allRepositories = [];
        let page = 1;
        let batch;

        do {
            const url = new URL("https://api.github.com/users/willymtana254-boop/repos");
            url.search = new URLSearchParams({
                per_page: "100",
                sort: "updated",
                type: "owner",
                page: String(page)
            });

            const response = await fetch(url, {
                headers: { Accept: "application/vnd.github+json" }
            });
            if (!response.ok) throw new Error(`GitHub returned ${response.status}`);

            batch = await response.json();
            if (!Array.isArray(batch)) throw new Error("GitHub returned an unexpected response");
            allRepositories.push(...batch);
            page += 1;
        } while (batch.length === 100);

        repositories = allRepositories;
        if (repoCount) repoCount.textContent = String(repositories.length);

        if (repoLanguage) {
            const languages = [...new Set(repositories.map((repository) => repository.language).filter(Boolean))]
                .sort((first, second) => first.localeCompare(second));
            languages.forEach((language) => {
                const option = createElement("option", "", language);
                option.value = language;
                repoLanguage.append(option);
            });
            repoLanguage.disabled = false;
        }
        if (repoSearch) repoSearch.disabled = false;

        repoGrid.setAttribute("aria-busy", "false");
        renderRepositories();
    } catch (error) {
        console.error("Unable to load GitHub repositories:", error);
        repoGrid.setAttribute("aria-busy", "false");
        repoStatus.textContent = "Projects could not be loaded right now. Browse all repositories directly on GitHub.";
    }
}

if (repoSearch) repoSearch.addEventListener("input", renderRepositories);
if (repoLanguage) repoLanguage.addEventListener("change", renderRepositories);
loadRepositories();