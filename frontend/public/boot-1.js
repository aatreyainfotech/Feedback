// Ignores a harmless browser error (DataCloneError from PerformanceServerTiming). Kept outside index.html for the CSP.
window.addEventListener("error",function(e){if(e.error instanceof DOMException&&e.error.name==="DataCloneError"&&e.message&&e.message.includes("PerformanceServerTiming")){e.stopImmediatePropagation();e.preventDefault()}},true);
