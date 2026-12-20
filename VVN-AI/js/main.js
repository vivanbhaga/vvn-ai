
document.addEventListener("DOMContentLoaded", () => {
    console.log("VVN AI homepage loaded successfully.");

    document.querySelectorAll(".service-card").forEach(card => {
        card.addEventListener("mouseenter", () => {
            card.style.transition = "0.3s ease";
        });
    });
});
