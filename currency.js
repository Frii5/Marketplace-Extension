// Converts any currency to EUR, type has to be string such as "USD"
function convertToEUR(amount, currency, exchangeData) {
    if (currency === "EUR") {
        return amount;
    }

    return amount / exchangeData.rates[currency];
}

async function fetchExchangeRates() {

    const EXCHANGE_API_URL = "https://api.frankfurter.dev/v1/latest?base=EUR";
    const response = await fetch(EXCHANGE_API_URL);

    if (!response.ok) {
        throw new Error("Exchange Rate API did not respond.");
    }

    const data = await response.json();

    return {
        fetchedAt: Date.now(),
        base: data.base,
        date: data.date,
        rates: data.rates
    };
}

async function getExchangeData() {

    const data = await chrome.storage.local.get("exchangeData");
    const ONE_DAY = 24*60*60*1000;

    if (!data.exchangeData) {
        const exchangeData = await fetchExchangeRates();
        await chrome.storage.local.set({
            exchangeData: exchangeData
        });

        return exchangeData

    } else {

        const age = Date.now() - data.exchangeData.fetchedAt;
        if (age > ONE_DAY) {
            const exchangeData = await fetchExchangeRates();
            await chrome.storage.local.set({
            exchangeData: exchangeData
            });

            return exchangeData    
        } else {
            return data.exchangeData
        }
    }
}

async function testExchange() {
    console.log("exchange test");

    const exchangeData = await getExchangeData();

    console.log(
        convertToEUR(100, "DKK", exchangeData)
    );
}

testExchange();