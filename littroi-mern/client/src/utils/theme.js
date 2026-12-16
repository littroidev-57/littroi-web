// Every public page uses the teal theme: the fixed gradient plus the white Syne/Poppins navbar and footer.
// Only the admin studio at /studio-hq keeps its own look (it renders without the site navbar and footer).
export const isTealRoute = (pathname) => !pathname.startsWith("/studio-hq");
