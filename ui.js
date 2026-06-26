const grades = ["P","F","G","G+","VG","VG+","EX","NM","M","S"]

let mediaState = null
let sleeveState = null

// Build UI containers:
const panel = document.createElement("div");
panel.id = "extension-panel"

const mediaButtonRow = document.createElement("div");
mediaButtonRow.className = "media-button-row"

const sleeveButtonRow = document.createElement("div");
sleeveButtonRow.className = "sleeve-button-row"

for (const grade of grades) {
    const mediaButton = document.createElement("button");
    mediaButton.className = "grade-button"
    mediaButton.innerText = grade;

    mediaButton.addEventListener("click", function () {
        mediaState = grade;
        console.log("Media selected:", mediaState);
    });
    mediaButtonRow.appendChild(mediaButton);

    const sleeveButton = document.createElement("button");
    sleeveButton.className = "grade-button"
    sleeveButton.innerText = grade;

    sleeveButton.addEventListener("click", function () {
        sleeveState = grade;
        console.log("Sleeve selected:", sleeveState);
    });
    sleeveButtonRow.appendChild(sleeveButton);
}

panel.appendChild(mediaButtonRow);
panel.appendChild(sleeveButtonRow);


