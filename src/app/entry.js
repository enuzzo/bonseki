// Only the local workshop has the historic editor and its saved worlds.
if (import.meta.env.MODE === "pages" || location.search.includes("acqua")) {
  import("./lab.jsx").catch((error) => {
    window.dispatchEvent(new Event("bonseki-errore"));
    console.error(error);
  });
} else import("../legacy/main.jsx");
