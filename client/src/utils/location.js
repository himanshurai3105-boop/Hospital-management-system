// Phone ki location lo. GPS ki pehli reading aksar kam sahi hoti hai, isliye kuch second tak
// sunte hain aur sabse sahi reading lete hain (±25 m mil jaaye to turant).
export const getBestPosition = ({ goodEnough = 25, maxWait = 10000 } = {}) =>
  new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("This browser cannot share your location. Please use Chrome or Safari on your phone."));
      return;
    }
    let best = null;
    let done = false;
    const finish = (fn) => {
      if (done) return;
      done = true;
      navigator.geolocation.clearWatch(watch);
      clearTimeout(timer);
      fn();
    };
    const watch = navigator.geolocation.watchPosition(
      (p) => {
        if (!best || p.coords.accuracy < best.accuracy) {
          best = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
        }
        if (best.accuracy <= goodEnough) finish(() => resolve(best));
      },
      (e) => {
        if (best) return finish(() => resolve(best));
        const msg =
          e.code === 1
            ? "Location permission is blocked. Allow location for this website in your browser settings, then try again."
            : e.code === 3
            ? "Finding your location took too long. Step near a window and try again."
            : "Your location could not be found. Turn on GPS / location and try again.";
        finish(() => reject(new Error(msg)));
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: maxWait }
    );
    const timer = setTimeout(
      () => finish(() => (best ? resolve(best) : reject(new Error("Finding your location took too long. Turn on GPS and try again.")))),
      maxWait
    );
  });
