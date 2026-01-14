// popup.tsx
import { useEffect, useState } from "react"

function IndexPopup() {
  const [deltas, setDeltas] = useState<Record<
    string,
    { value: number }
  > | null>(null)
  const [lastCheck, setLastCheck] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    console.log("Loading from chrome.storage.local...")

    chrome.storage.local.get(["portfolioDeltas", "lastCheckTime"], (result) => {
      console.log("Raw result:", result)

      // Parse portfolioDeltas (might be stringified)
      let parsedDeltas: Record<string, { value: number }> | null = null
      if (result.portfolioDeltas) {
        try {
          parsedDeltas =
            typeof result.portfolioDeltas === "string"
              ? JSON.parse(result.portfolioDeltas)
              : result.portfolioDeltas
        } catch (e) {
          console.error("Error parsing deltas:", e)
        }
      }

      // Parse lastCheckTime (might be stringified)
      let parsedTime: number | null = null
      if (result.lastCheckTime) {
        try {
          parsedTime =
            typeof result.lastCheckTime === "string"
              ? parseInt(result.lastCheckTime, 10)
              : result.lastCheckTime
        } catch (e) {
          console.error("Error parsing time:", e)
        }
      }

      console.log("Parsed deltas:", parsedDeltas)
      console.log("Parsed time:", parsedTime)

      setDeltas(parsedDeltas)
      setLastCheck(parsedTime)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div style={{ padding: 16, width: 300 }}>
        <p>Loading...</p>
      </div>
    )
  }

  if (!deltas || Object.keys(deltas).length === 0) {
    return (
      <div style={{ padding: 16, width: 300 }}>
        <p>No data yet. Visit your Webull portfolio page!</p>
      </div>
    )
  }

  return (
    <div style={{ padding: 16, width: 300 }}>
      <h2>Portfolio Changes</h2>
      <p>
        Last checked:{" "}
        {lastCheck ? new Date(lastCheck).toLocaleTimeString() : "Never"}
      </p>

      {Object.entries(deltas).map(([symbol, data]) => (
        <div
          key={symbol}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "8px 0"
          }}>
          <strong>{symbol}</strong>
          <span
            style={{
              color: data.value >= 0 ? "#00C087" : "#FF5252",
              fontWeight: "bold"
            }}>
            {data.value >= 0 ? "+" : ""}${data.value.toFixed(2)}
          </span>
        </div>
      ))}
    </div>
  )
}

export default IndexPopup
