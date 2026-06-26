function parseConditionText(text) {
    const rawLines = text.split("\n");
    const cleanLines = [];

    for (const rawLine of rawLines) {
        const cleanLine = rawLine.trim();

        if (cleanLine.length > 0) {
            cleanLines.push(cleanLine);
        }
    }

    let mediaCondition = null;
    let sleeveCondition = null;

    for (const line of cleanLines) {
        if (line.startsWith("Media Condition:")) {
            mediaCondition = line.replace("Media Condition:", "").trim();
        }
        if (line.startsWith("Sleeve Condition:")) {
            sleeveCondition = line.replace("Sleeve Condition:", "").trim();
        }
    }

    return {
        mediaCondition: mediaCondition,
        sleeveCondition: sleeveCondition
    };
}

function extractCondition(row) {
    const conditionBlock = row.querySelector(".item_condition");

    let mediaCondition = null;
    let sleeveCondition = null;

    if (conditionBlock !== null) {
        const parsedConditions = parseConditionText(conditionBlock.innerText);
        
        mediaCondition = parsedConditions.mediaCondition;
        sleeveCondition = parsedConditions.sleeveCondition;
    }

    return {
        mediaCondition: mediaCondition,
        sleeveCondition: sleeveCondition
    }
}

function extractSellerInfo(row) {
    const sellerInfo = row.querySelector(".seller_info");

    if (sellerInfo === null) {
        return null;
    }

    const listItems = sellerInfo.querySelectorAll("li")

    let country = null;
    let ratingPercent = null;
    let ratingCount = null;

    for (const listItem of listItems) {
        const text = listItem.innerText.trim();

        if (text.startsWith("Ships From:")) {
            country = text.replace("Ships From:","").trim()
        }
    }

    const strongs = sellerInfo.querySelectorAll("strong");
    let ratingPercet = null;
    if (strongs.length > 1) {
        ratingPercent = strongs[1].innerText.trim();
    }

    const ratingCountElement = sellerInfo.querySelector(".section_link")
    if (ratingCountElement !== null) {
        ratingCount = ratingCountElement.innerText
            .replace("ratings", "")
            .replace(",","")
            .trim();
    }

    return {
        country: country,
        ratingPercent: ratingPercent,
        ratingCount: ratingCount
    }
}

console.log("Extension loaded");
const rows = document.querySelectorAll(".shortcut_navigable");
const listings = [];

for (const row of rows) {
    const conditions = extractCondition(row);
    const sellerInfo = extractSellerInfo(row);

    const priceValue = row.querySelector(".price").getAttribute("data-pricevalue") ?? null;
    const currency = row.querySelector(".price").getAttribute("data-currency") ?? null;

    const listing = {
        mediaCondition: conditions.mediaCondition,
        sleeveCondition: conditions.sleeveCondition,
        priceValue: priceValue,
        currency: currency,
        country: sellerInfo.country,
        ratingPercent: sellerInfo.ratingPercent,
        ratingCount: sellerInfo.ratingCount
    };

    listings.push(listing);
}

console.table(listings);




























