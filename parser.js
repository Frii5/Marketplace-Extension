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

const GRADE_SCORES = {
    "Poor (P)": 0,
    "Fair (F)": 0.5,
    "Good (G)": 1,
    "Good Plus (G+)": 1.5,
    "Very Good (VG)": 2.5,
    "Very Good Plus (VG+)": 5,
    "Near Mint (NM or M-)": 10,
    "Mint (M)": 12,
    "Sealed": 14,

    "No Cover": 0,
    "Generic": 0
};

const MEDIA_WEIGHT = 0.75;
const SLEEVE_WEIGHT = 1 - MEDIA_WEIGHT;

class Listing {
    constructor(row) {
        const conditions = extractCondition(row);
        const sellerInfo = extractSellerInfo(row);
        const price = row.querySelector(".price");

        this.mediaCondition = conditions.mediaCondition;
        this.sleeveCondition = conditions.sleeveCondition;
        this.priceValue = Number(price.dataset.pricevalue ?? null);
        this.currency = price.dataset.currency ?? null;
        this.country = sellerInfo.country;
        this.ratingPercent = sellerInfo.ratingPercent;
        this.ratingCount = Number(sellerInfo.ratingCount);
        this.priceEUR = null
        this.effectiveGrade = null
    }

    computeEURprice(exchangeData) {
        this.priceEUR = convertToEUR(
            this.priceValue,
            this.currency,
            exchangeData
        )
    }

    computeEffectiveGrade() {
        const media = GRADE_SCORES[this.mediaCondition];
        const sleeve = GRADE_SCORES[this.sleeveCondition];

        this.effectiveGrade = 
            media * MEDIA_WEIGHT + 
            sleeve * SLEEVE_WEIGHT
    }

}

async function loadMarketplace() {
    const exchangeData = await getExchangeData();
    const rows = document.querySelectorAll(".shortcut_navigable");
    const listings = [];

    for (const row of rows) {
        const listing = new Listing(row);
        listing.computeEURprice(exchangeData);
        listing.computeEffectiveGrade();
        listings.push(listing);
    }

    console.table(listings);
    return listings;
}

async function main() {
    const listings = await loadMarketplace();

    const clusters = buildGradeClusters(listings);

    console.table(
        clusters.map(cluster => ({
            defaultGrade: cluster.defaultGrade,
            center: cluster.center,
            count: cluster.count,
            anchorPrice: cluster.anchorPrice
        }))
    );

    console.log(clusters);
}

main();






































