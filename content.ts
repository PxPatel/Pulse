import type { PlasmoCSConfig } from "plasmo"

import { Storage } from "@plasmohq/storage"
import { SecureStorage } from "@plasmohq/storage/secure"

export const config: PlasmoCSConfig = {
  matches: ["https://app.webull.com/account"],
  all_frames: true
}

let lastScrapeTime = 0
const COOLDOWN_MS = 2 * 60 * 1000 // 2 minutes

console.log("This is Pulse!")

// ##########################################################################################

const storage = new Storage({
  area: "local"
})

async function initStorage() {
  // await storage.setPassword(process.env.PLASMO_PUBLIC_STORAGE_PASSWORD)
}

initStorage()

const setSnapshotEntry = async (
  items: Record<string, [number, number, number, string]>
) => {
  await storage.setItems(items)
}

const doesEntryExist = async (symbol: string) => {
  const data = await storage.get(symbol)
  return data ? true : false
}

const clearSnapshot = async () => {
  await storage.clear(true)
}

const getSnapshotEntry = async (keys: string[]) => {
  return await storage.getItems(keys)
}

// Wait for the table to appear
function waitForElement(selector, timeout = 10000) {
  return new Promise((resolve, reject) => {
    // Check if already exists
    if (document.querySelector(selector)) {
      return resolve(document.querySelector(selector))
    }

    // Watch for it to appear
    const observer = new MutationObserver(() => {
      if (document.querySelector(selector)) {
        observer.disconnect()
        resolve(document.querySelector(selector))
      }
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true
    })

    // Timeout
    setTimeout(() => {
      observer.disconnect()
      reject(new Error("Element not found"))
    }, timeout)
  })
}

// ##########################################################################################

// Scrap the HTML to get the symbol and the price
async function init() {
  const now = Date.now()

  // Check cooldown
  if (now - lastScrapeTime < COOLDOWN_MS) {
    console.log(
      "Cooldown active, skipping scrape. Time remaining:",
      Math.round((COOLDOWN_MS - (now - lastScrapeTime)) / 1000),
      "seconds"
    )
    return
  }

  console.log("Starting portfolio scrape...")
  lastScrapeTime = now

  try {
    await waitForElement("table") // Or whatever selector Webull uses
    await new Promise((resolve) => setTimeout(resolve, 500)) // Extra 500ms buffer
    const portfolio = scrapePortfolio()
    await launchDelta(portfolio)
  } catch (err) {
    console.error("Failed to load portfolio data:", err)
  }
}

init()

const scrapePortfolio = () => {
  const table = document.querySelector("table")
  const tbody = table.querySelector("tbody")
  const innerHTML = tbody.innerHTML

  // Create temp element to parse
  const tempDiv = document.createElement("div")
  tempDiv.innerHTML = innerHTML

  // Get all ticker elements. Find all <p> tags
  const tickerElements = Array.from(tempDiv.querySelectorAll("p")).filter(
    (p) => {
      const text = p.textContent.trim()
      return /^[A-Z]{1,5}$/.test(text)
    }
  )

  const positions: Record<
    string,
    { quantity: number; marketValue: number; lastPrice: number }
  > = {}

  tickerElements.forEach((tickerEl) => {
    const symbol = tickerEl.textContent.trim()

    // Get the parent span, then navigate to siblings
    const parentSpan = tickerEl.closest("span")
    const allSpans = Array.from(tempDiv.querySelectorAll("span"))
    const parentIndex = allSpans.indexOf(parentSpan)

    // The pattern after ticker span:
    // span[1] = quantity
    // span[2] = market value
    // span[3] = last price
    const quantity = allSpans[parentIndex + 1]?.textContent.trim()
    const marketValue = allSpans[parentIndex + 2]?.textContent.trim()
    const lastPrice = allSpans[parentIndex + 3]?.textContent.trim()

    positions[symbol] = {
      quantity: parseFloat(quantity),
      marketValue: parseFloat(marketValue.replace(/,/g, "")),
      lastPrice: parseFloat(lastPrice.replace(/,/g, ""))
    }
  })

  console.log(positions)
  return positions
}
// ##########################################################################################

const updatePortfolio = async (
  portfolio: Record<
    string,
    {
      quantity: number
      marketValue: number
      lastPrice: number
    }
  >,
  time: number
) => {
  const payload = {}
  Object.keys(portfolio).forEach((symbol) => {
    const position = portfolio[symbol]
    payload[symbol] = [position.marketValue, position.lastPrice, time]
  })

  await setSnapshotEntry(payload)
}

const injectDeltaColumn = (deltas: Record<string, { value: number }>) => {
  const table = document.querySelector("table")
  if (!table) return

  const headerRow = table.querySelector("tr")
  const tbody = table.querySelector("tbody")

  // === ADD HEADER ===
  const fourthHeader = headerRow.children[3]

  const newHeader = document.createElement("th")
  newHeader.className = fourthHeader.className
  newHeader.style.textAlign = "right"
  newHeader.style.padding = "0px 10px 0px 20px"

  // Create nested span structure
  const outerSpan = document.createElement("span")
  outerSpan.className = ""
  outerSpan.style.display = "block"

  const textSpan = document.createElement("span")
  textSpan.textContent = "Δ Since Last"

  outerSpan.appendChild(textSpan)
  newHeader.appendChild(outerSpan)

  // Add resize handle span
  const resizeSpan = document.createElement("span")
  const resizeClass =
    fourthHeader.querySelector('span[style*="touch-action"]')?.className ||
    "jss457"
  resizeSpan.className = resizeClass
  resizeSpan.style.touchAction = "none"
  newHeader.appendChild(resizeSpan)

  // Insert as second to last
  const lastHeader = headerRow.lastElementChild
  headerRow.insertBefore(newHeader, lastHeader)

  // === ADD DATA CELLS ===
  const bodyRows = tbody.querySelectorAll("tr")
  const fourthCell = bodyRows[0]?.children[3]

  bodyRows.forEach((row) => {
    // Find ticker symbol
    const tickerEl = row.querySelector("p")
    const symbol = tickerEl?.textContent.trim()

    // Create new cell
    const deltaCell = document.createElement("td")
    deltaCell.className = fourthCell?.className || ""
    deltaCell.style.textAlign = "right"
    deltaCell.style.padding = "0px 10px 0px 20px"

    // Create span wrapper
    const span = document.createElement("span")

    if (symbol && deltas[symbol]) {
      const delta = deltas[symbol].value
      span.textContent =
        delta >= 0 ? `+$${delta.toFixed(2)}` : `$${delta.toFixed(2)}`
      span.style.color = delta >= 0 ? "#00C087" : "#FF5252"
      span.style.fontWeight = "bold"
    } else {
      span.textContent = "--"
      span.style.color = "#666"
    }

    deltaCell.appendChild(span)

    // Insert as second to last
    const lastCell = row.lastElementChild
    row.insertBefore(deltaCell, lastCell)
  })
}

const launchDelta = async (
  portfolio: Record<
    string,
    {
      quantity: number
      marketValue: number
      lastPrice: number
    }
  >
) => {
  // Get previous values
  const snapshot = await getSnapshotEntry(Object.keys(portfolio))
  console.log(snapshot)

  // Calculate the delta for values we have
  const deltas: Record<string, { value: number }> = {}
  Object.keys(portfolio).forEach((symbol) => {
    var valueDelta = null

    if (Object.hasOwn(snapshot, symbol)) {
      valueDelta = Number(
        (
          portfolio[symbol].marketValue - parseFloat(snapshot[symbol][0])
        ).toFixed(2)
      )
    }

    deltas[symbol] = {
      value: valueDelta
    }
  })

  console.log(deltas)

  // Save deltas in local
  const time = Date.now()
  await storage.set("portfolioDeltas", deltas)

  const firstValue = Object.values(snapshot)[0][2] ?? null
  await storage.set("lastCheckTime", firstValue)

  // Update snapshot
  await updatePortfolio(portfolio, time)
}

// Run every time tab becomes visible

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    console.log("Tab is visible, scraping portfolio...")
    init()
  }
})
