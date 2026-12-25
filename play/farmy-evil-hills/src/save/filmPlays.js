


export const RETRY_KEY = 'feh.retry';






export const filmPlays = ({ seen, retry, continues, resumes, inRoom }) => !resumes && !inRoom && !(seen && retry && !continues);
