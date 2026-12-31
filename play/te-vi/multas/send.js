
export const ADDRESS = 'https://magesticanstudios.com/play/te-vi/multas/';


export const said = (n, who, fine) => `Multa N.º ${n}. ${who}: ${fine[0].toLowerCase()}${fine.slice(1)}`;


export const letter = (n, fine) => `${fine} ${ADDRESS}?from=wa#multa-${n}`;


export const whatsapp = (n, fine) => `https://wa.me/?text=${encodeURIComponent(letter(n, fine))}`;


export const PLACES = Object.freeze(['yt', 'wa', 'mvd']);
export const cameFrom = (search = '') => { const f = new URLSearchParams(search).get('from'); return PLACES.includes(f) ? f : f ? 'other' : 'none'; };
