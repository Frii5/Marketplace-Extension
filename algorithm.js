function uniqueMediaGrades(listings) {
    const counts = {};

    for (const grade of listings.mediaCondition) {
        if (grade in counts) {
            counts[grade]++;
        } else {
            counts[grade] = 1;
        }
    }
    
    return counts;
}



