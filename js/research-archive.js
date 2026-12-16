
document.addEventListener("DOMContentLoaded", async () => {
  const piles = document.querySelectorAll(".archive-pile");
  const deck = document.getElementById("archive-deck");
  const viewer = document.getElementById("archive-viewer");

  const canvas = document.getElementById("archive-pdf");
  const title = document.getElementById("viewer-title");
  const part = document.getElementById("viewer-part");
  const pageLabel = document.getElementById("viewer-page");

  const closeButton = document.getElementById("viewer-close");
  const prevButton = document.getElementById("viewer-prev");
  const nextButton = document.getElementById("viewer-next");

  if (!piles.length || !canvas || !window.pdfjsLib) {
    console.error("Research Archive: PDF.js or page elements not found.");
    return;
  }

  const pdfPath =
    "assets/projects/electoral-research/research-presentation.pdf";

  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  let pdfDocument = null;
  let currentPage = 1;
  let startPage = 1;
  let endPage = 1;
  let rendering = false;
  let pendingPage = null;

  const context = canvas.getContext("2d");

  try {
    const loadingTask = pdfjsLib.getDocument(pdfPath);
    pdfDocument = await loadingTask.promise;
  } catch (error) {
    console.error("Could not load research PDF:", error);
    alert("PDF could not be loaded. Please check the PDF file path.");
    return;
  }

  async function renderPage(pageNumber) {
    if (rendering) {
      pendingPage = pageNumber;
      return;
    }

    rendering = true;

    try {
      const page = await pdfDocument.getPage(pageNumber);

      const container = canvas.parentElement;
      const baseViewport = page.getViewport({ scale: 1 });

      const availableWidth = container.clientWidth;
      const availableHeight = container.clientHeight;

      const scale = Math.min(
        availableWidth / baseViewport.width,
        availableHeight / baseViewport.height
      );

      const viewport = page.getViewport({ scale });

      const pixelRatio = window.devicePixelRatio || 1;

      canvas.width = Math.floor(viewport.width * pixelRatio);
      canvas.height = Math.floor(viewport.height * pixelRatio);

      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;

      pageLabel.textContent =
        `PAGE ${String(currentPage).padStart(2, "0")} / ${String(endPage).padStart(2, "0")}`;

      prevButton.disabled = currentPage <= startPage;
      nextButton.disabled = currentPage >= endPage;

    } catch (error) {
      console.error("Page rendering failed:", error);
    }

    rendering = false;

    if (pendingPage !== null) {
      const nextPage = pendingPage;
      pendingPage = null;
      renderPage(nextPage);
    }
  }

  piles.forEach((pile) => {
    pile.addEventListener("click", () => {
      startPage = Number(pile.dataset.start);
      endPage = Number(pile.dataset.end);
      currentPage = startPage;

      title.textContent = pile.dataset.title;
      part.textContent =
        `PART ${String(Number(pile.dataset.start) === 8 ? 3 : Number(pile.dataset.start) === 11 ? 4 : 5).padStart(2, "0")}`;

      deck.hidden = true;
      viewer.hidden = false;

      renderPage(currentPage);

      viewer.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  });

  prevButton.addEventListener("click", () => {
    if (currentPage > startPage && !rendering) {
      currentPage--;
      renderPage(currentPage);
    }
  });

  nextButton.addEventListener("click", () => {
    if (currentPage < endPage && !rendering) {
      currentPage++;
      renderPage(currentPage);
    }
  });

  closeButton.addEventListener("click", () => {
    viewer.hidden = true;
    deck.hidden = false;

    canvas.width = 0;
    canvas.height = 0;

    deck.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });
});
