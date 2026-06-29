// Stat Helpers
function mean(values) {
    if (values.length === 0) {
        return null;
    }

    let total = 0;

    for (const value of values) {
        total += value;
    }

    return total / values.length;
}

function median(values) {
    if (values.length === 0) {
        return null;
    }

    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 1) {
        return sorted[middle];
    }

    return (sorted[middle - 1] + sorted[middle]) / 2;
}

function quantile(values, q) {
    if (values.length === 0) {
        return null;
    }

    if (q < 0 || q > 1) {
        throw new Error("q must be between 0 and 1.");
    }

    const sorted = [...values].sort((a, b) => a - b);

    const position = (sorted.length - 1) * q;
    const base = Math.floor(position);
    const rest = position - base;

    if (sorted[base + 1] !== undefined) {
        return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    }

    return sorted[base];
}

function removeOutliersIQR(values) {
    if (values.length < 4) {
        return values;
    }

    const q1 = quantile(values, 0.25);
    const q3 = quantile(values, 0.75);
    const iqr = q3 - q1;

    const lower = q1 - 1.5 * iqr;
    const upper = q3 + 1.5 * iqr;

    return values.filter(value => value >= lower && value <= upper);
}

function computeAnchorprices(prices) {
    const validPrices = prices
        .filter(price => Number.isFinite(price) && price > 0)
        .sort((a,b) => a - b);

    if (validPrices.length === 0) {
        return null;
    }

    if (validPrices.length < 4) {
        return median(validPrices);
    }
    
    const cleanedPrices = removeOutliersIQR(validPrices);

    if (cleanedPrices.length === 0) {
        return median(validPrices);
    }

    if (cleanedPrices.length < 4) {
        return median(cleanedPrices);
    }

    // Construct empty array for price bins 1 eur increments
    const maxPrice = Math.ceil(Math.max(...cleanedPrices));
    const bins = Array.from(
        {length: maxPrice + 1},
        () => []
    );

    // Populate bins
    for (const price of cleanedPrices) {
        const idx = Math.floor(price);
        bins[idx].push(price);
    }

    // Find longest bin length
    let maxBinCount = 0;
    for (const bin of bins) {
        if (bin.length > maxBinCount) {
            maxBinCount = bin.length;
        }
    }

    const densestPrices = [];

    for (const bin of bins) {
        if (bin.length === maxBinCount) {
            densestPrices.push(...bin)
        }
    }
    // DEBUG
    console.log("validPrices", validPrices);
    console.log("cleanedPrices", cleanedPrices);
    console.log("bins", bins);
    console.log("maxBinCount", maxBinCount);
    console.log("densestPrices", densestPrices);
    console.log("anchor", median(densestPrices));


    return median(densestPrices);

}


function uniqueMediaGrades(listings) {
    const counts = {};

    for (const listing of listings) {
        const grade = listing.mediaCondition;

        if (grade in counts) {
            counts[grade]++;
        } else {
            counts[grade] = 1;
        }
    }
    
    return counts;
}

class Cluster {
    constructor(defaultGrade, center) {
        this.defaultGrade = defaultGrade;
        this.center = center;
        this.listings = [];
        this.anchorPrice = null;
    }

    clear() {
        this.listings = [];
    }

    addListing(listing) {
        this.listings.push(listing);
    }

    updateCenter() {
        if (this.listings.length === 0) {
            return this.center;
        }

        let total = 0;

        for (const listing of this.listings) {
            total += listing.effectiveGrade;
        }

        const oldCenter = this.center;
        this.center = total / this.listings.length;

        return Math.abs(this.center - oldCenter);
    }

    get count() {
        return this.listings.length;
    }

    AnchorPrices() {
        const prices = [];
        for (const listing of this.listings) {
            if (Number.isFinite(listing.priceEUR) && listing.priceEUR > 0) {
                prices.push(listing.priceEUR);
            }
        }

        this.anchorPrice = computeAnchorprices(prices);
        return this.anchorPrice;
    }
}

// Needs to be better than this:::
function filterMarketplaceGrades(counts, totalListings) {
    const uniqueGrades = Object.keys(counts);

    if (totalListings <= 5) {
        return uniqueGrades;
    }

    const minCount = Math.max(
        2, Math.ceil(totalListings * 0.05)
    );

    return uniqueGrades.filter(grade => counts[grade] >= minCount);
}

function initializeClusters(filteredGrades) {
    const clusters = [];

    for (const grade of filteredGrades) {
        const center = GRADE_SCORES[grade];

        if (center === undefined) {
            console.warn("Unknown grade ignored: ${grade}");
            continue;
        }

        clusters.push(
            new Cluster(grade, center)
        );
    }

    clusters.sort((a,b) => a.center - b.center)

    return clusters;
}

function findClosestCluster(listing, clusters) {
    let closest = null;
    let bestDistance = Infinity;

    for (const cluster of clusters) {
        const distance = Math.abs(
            listing.effectiveGrade - cluster.center
        );

        if (distance < bestDistance) {
            bestDistance = distance;
            closest = cluster;
        }
    }

    return closest;
}

function ListingsToClusters(listings, clusters) {
    for (const cluster of clusters) {
        cluster.clear()
    }

    for (const listing of listings) {
        const closestCluster = findClosestCluster(
            listing, clusters
        );

        closestCluster.addListing(listing);
    }
}

function runKMeans(listings, clusters, maxIter = 20, tol = 0.001) {
    for (let iter = 0; iter < maxIter; iter++) {
        ListingsToClusters(listings, clusters);

        let maxMovement = 0;

        for (const cluster of clusters) {
            const movement = cluster.updateCenter();

            if (movement > maxMovement) {
                maxMovement = movement
            }
        }

        if (maxMovement < tol) {
            break;
        }
    }

    ListingsToClusters(listings, clusters);
    return clusters;
}

function buildGradeClusters(listings) {
    const counts = uniqueMediaGrades(listings);

    const filteredGrades = filterMarketplaceGrades(
        counts, listings.length
    );

    const initialClusters = initializeClusters(
        filteredGrades
    );

    const clusters = runKMeans(
        listings,
        initialClusters
    );

    for (const cluster of clusters) {
        cluster.AnchorPrices();
    }

    return clusters;
}






















