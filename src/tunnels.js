// Underground coordinates, independent of the camera. Path endpoints are workplaces.
export const entrance = {x:530,y:0}
export const pantryPath = [entrance,{x:537,y:41},{x:525,y:78},{x:546,y:116}]
export const queenPath = [...pantryPath,{x:468,y:122},{x:409,y:158},{x:357,y:168},{x:302,y:212},{x:252,y:218}]
export const nursePath = [...pantryPath,{x:627,y:122},{x:680,y:148},{x:752,y:162},{x:812,y:196},{x:860,y:196}]
export const digPaths = [
  [...nursePath,{x:853,y:259},{x:802,y:288},{x:758,y:294},{x:699,y:360}],
  [...queenPath,{x:263,y:276},{x:320,y:306},{x:364,y:308},{x:397,y:376}],
  [...nursePath,{x:924,y:205},{x:988,y:265},{x:988,y:318},{x:951,y:384}],
  [...queenPath,{x:209,y:229},{x:147,y:269},{x:112,y:274},{x:98,y:329},{x:134,y:348}]
]

// Keep the pantry prefix so the existing tunnel walker can backtrack from
// either entrance, even when a worker changes task halfway up the east shaft.
export const shaftPath = [...pantryPath,{x:622,y:83},{x:683,y:78},{x:734,y:40},{x:742,y:0}]
