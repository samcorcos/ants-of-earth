// Report the same time on the field and in Atlas. Progress is derived
// from a floating-point simulation clock at thirty ticks per second.
export const timeLeft=t=>Math.max(0,Math.ceil((1-t.progress)*t.duration-1e-6))

// The first expedition in flight wins a tie, so a new queen must launch
// strictly before the displayed limit. Travel times are whole seconds.
export const launchWindow=(t,travel)=>Math.max(0,timeLeft(t)-travel)
