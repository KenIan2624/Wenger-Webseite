/**
 * WENGER ALFRED – Interaktionen
 * Leistungssuche, Projektfilter, Bilder-Lightbox und Anfrageformular.
 *
 * 
 */
const BUSINESS_EMAIL = "wenger.alfred@web.de";

document.addEventListener("DOMContentLoaded", () => {
    // Aktiven Navigationspunkt passend zum aktuell sichtbaren Abschnitt setzen.
    const navLinks = [...document.querySelectorAll('.main-nav a[href*="#"]')];
    const navSections = navLinks
        .map((link) => document.querySelector(link.getAttribute("href").split("#")[1]
            ? `#${CSS.escape(link.getAttribute("href").split("#")[1])}`
            : ""))
        .filter(Boolean);

    if (navLinks.length && navSections.length && "IntersectionObserver" in window) {
        const sectionToLink = new Map();
        navLinks.forEach((link) => {
            const hash = link.getAttribute("href").split("#")[1];
            const section = hash ? document.getElementById(hash) : null;
            if (section) sectionToLink.set(section, link);
        });

        const observer = new IntersectionObserver((entries) => {
            const visible = entries
                .filter((entry) => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
            if (!visible.length) return;

            const activeLink = sectionToLink.get(visible[0].target);
            if (!activeLink) return;
            navLinks.forEach((link) => {
                link.classList.toggle("active", link === activeLink);
                if (link === activeLink) link.setAttribute("aria-current", "location");
                else link.removeAttribute("aria-current");
            });
        }, {
            root: null,
            rootMargin: "-22% 0px -58% 0px",
            threshold: [0, 0.1, 0.25, 0.5, 0.75]
        });

        sectionToLink.forEach((link, section) => observer.observe(section));
    } else if (navLinks.length) {
        // Fallback für ältere Browser.
        const updateActiveLink = () => {
            let current = navLinks[0];
            navLinks.forEach((link) => {
                const id = link.getAttribute("href").split("#")[1];
                const section = id ? document.getElementById(id) : null;
                if (section && section.getBoundingClientRect().top <= 150) current = link;
            });
            navLinks.forEach((link) => link.classList.toggle("active", link === current));
        };
        window.addEventListener("scroll", updateActiveLink, { passive: true });
        updateActiveLink();
    }

    // Leistungsfinder
    const searchInput = document.querySelector("#serviceSearch");
    const serviceCards = [...document.querySelectorAll("#serviceCards .service-card")];
    const noResults = document.querySelector("#noResults");

    searchInput?.addEventListener("input", () => {
        const query = searchInput.value.toLocaleLowerCase("de").trim();
        let visibleCount = 0;

        serviceCards.forEach((card) => {
            const matches = card.dataset.service.toLocaleLowerCase("de").includes(query);
            card.hidden = !matches;
            if (matches) visibleCount += 1;
        });

        if (noResults) noResults.hidden = visibleCount > 0;
    });

    // Projektgalerie filtern
    const filters = [...document.querySelectorAll(".filter")];
    const galleryTiles = [...document.querySelectorAll(".gallery-tile")];

    filters.forEach((filter) => {
        filter.addEventListener("click", () => {
            filters.forEach((item) => item.classList.remove("active"));
            filter.classList.add("active");

            galleryTiles.forEach((tile) => {
                const showAll = filter.dataset.filter === "all";
                tile.hidden = !showAll && tile.dataset.category !== filter.dataset.filter;
            });
        });
    });

    // Lightbox mit Tastaturbedienung
    const lightbox = document.querySelector("#lightbox");

    if (lightbox && galleryTiles.length) {
        const image = lightbox.querySelector("img");
        const counter = lightbox.querySelector(".counter");
        let currentIndex = 0;

        function visibleTiles() {
            return galleryTiles.filter((tile) => !tile.hidden);
        }

        function showImage(index) {
            const visible = visibleTiles();
            if (!visible.length) return;

            currentIndex = (index + visible.length) % visible.length;
            const tile = visible[currentIndex];
            image.src = tile.dataset.full;
            image.alt = tile.querySelector("img").alt;
            counter.textContent = `${currentIndex + 1} / ${visible.length}`;
            lightbox.classList.add("open");
            lightbox.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
        }

        function closeLightbox() {
            lightbox.classList.remove("open");
            lightbox.setAttribute("aria-hidden", "true");
            document.body.style.overflow = "";
        }

        galleryTiles.forEach((tile) => {
            tile.addEventListener("click", () => {
                showImage(visibleTiles().indexOf(tile));
            });
        });

        lightbox.querySelector(".close")?.addEventListener("click", closeLightbox);
        lightbox.querySelector(".prev")?.addEventListener("click", () => showImage(currentIndex - 1));
        lightbox.querySelector(".next")?.addEventListener("click", () => showImage(currentIndex + 1));
        lightbox.addEventListener("click", (event) => {
            if (event.target === lightbox) closeLightbox();
        });

        document.addEventListener("keydown", (event) => {
            if (!lightbox.classList.contains("open")) return;
            if (event.key === "Escape") closeLightbox();
            if (event.key === "ArrowLeft") showImage(currentIndex - 1);
            if (event.key === "ArrowRight") showImage(currentIndex + 1);
        });
    }

    // Formular erstellt einen E-Mail-Entwurf. Es findet kein Upload statt.
    const requestForm = document.querySelector("#requestForm");

    requestForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        const data = new FormData(requestForm);
        const files = requestForm.querySelector('[name="photos"]');
        const photoNames = files ? [...files.files].map((file) => file.name) : [];

        const subject = encodeURIComponent(
            `Projektanfrage – ${data.get("service") || "Sonstiges"}`
        );
        const body = [
            `Name: ${data.get("name") || "-"}`,
            `Telefon: ${data.get("phone") || "-"}`,
            `E-Mail: ${data.get("email") || "-"}`,
            `Ort / PLZ: ${data.get("location") || "-"}`,
            `Leistungsbereich: ${data.get("service") || "-"}`,
            "",
            "Beschreibung:",
            data.get("details") || "-",
            "",
            "Ausgewählte Fotos (bitte manuell anhängen):",
            photoNames.join("\\n") || "Keine"
        ].join("\\n");

        const status = document.querySelector("#formStatus");
        if (status) {
            status.textContent =
                "Dein E-Mail-Programm wird geöffnet. Bitte prüfe die Nachricht und hänge Fotos bei Bedarf an.";
        }

        window.location.href =
            `mailto:${BUSINESS_EMAIL}?subject=${subject}&body=${encodeURIComponent(body)}`;
    });

    // Bildergalerien auf den Leistungs-Unterseiten: Bilder groß anzeigen.
    const serviceGalleryButtons = [...document.querySelectorAll(".galerie .gallery-open")];

    if (serviceGalleryButtons.length) {
        const overlay = document.createElement("div");
        overlay.className = "lightbox";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Bildansicht");
        overlay.setAttribute("aria-hidden", "true");
        overlay.innerHTML = `
            <button class="close" type="button" aria-label="Schließen">×</button>
            <button class="prev" type="button" aria-label="Vorheriges Bild">‹</button>
            <img src="" alt="">
            <button class="next" type="button" aria-label="Nächstes Bild">›</button>
            <span class="counter"></span>
        `;
        document.body.append(overlay);

        const overlayImage = overlay.querySelector("img");
        const counter = overlay.querySelector(".counter");
        let activeIndex = 0;

        function openServiceImage(index) {
            activeIndex = (index + serviceGalleryButtons.length) % serviceGalleryButtons.length;
            const button = serviceGalleryButtons[activeIndex];
            const thumbnail = button.querySelector("img");
            overlayImage.src = button.dataset.full || thumbnail.src;
            overlayImage.alt = thumbnail.alt;
            counter.textContent = `${activeIndex + 1} / ${serviceGalleryButtons.length}`;
            overlay.classList.add("open");
            overlay.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
        }

        function closeServiceImage() {
            overlay.classList.remove("open");
            overlay.setAttribute("aria-hidden", "true");
            document.body.style.overflow = "";
        }

        serviceGalleryButtons.forEach((button, index) => {
            button.addEventListener("click", () => openServiceImage(index));
        });
        overlay.querySelector(".close").addEventListener("click", closeServiceImage);
        overlay.querySelector(".prev").addEventListener("click", () => openServiceImage(activeIndex - 1));
        overlay.querySelector(".next").addEventListener("click", () => openServiceImage(activeIndex + 1));
        overlay.addEventListener("click", (event) => {
            if (event.target === overlay) closeServiceImage();
        });
        document.addEventListener("keydown", (event) => {
            if (!overlay.classList.contains("open")) return;
            if (event.key === "Escape") closeServiceImage();
            if (event.key === "ArrowLeft") openServiceImage(activeIndex - 1);
            if (event.key === "ArrowRight") openServiceImage(activeIndex + 1);
        });
    }

});
