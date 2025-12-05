// src/utils/phishing.js
import React from "react";

export function extractFirstUrl(text) {
  if (!text) return null;
  const urlRegex = /(https?:\/\/[^\s]+)/i;
  const match = text.match(urlRegex);
  return match ? match[0] : null;
}

export function usePhishingCheck(url, debounceMs = 300) {
  const [state, setState] = React.useState({
    loading: false,
    is_phishing: false,
    phishing_score: 0,
    error: null,
  });

  React.useEffect(() => {
    if (!url) {
      setState({ loading: false, is_phishing: false, phishing_score: 0, error: null });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState(s => ({ ...s, loading: true, error: null }));
      fetch("http://127.0.0.1:5000/detect/url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
        signal: controller.signal,
      })
        .then(res => res.json())
        .then(data => {
          setState({
            loading: false,
            is_phishing: !!data.is_phishing,
            phishing_score: data.phishing_score ?? 0,
            error: data.error || null,
          });
        })
        .catch(err => {
          if (err.name !== "AbortError") {
            setState(s => ({ ...s, loading: false, error: err.message }));
          }
        });
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, debounceMs]);

  return state;
}
