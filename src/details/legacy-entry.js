const destination = new URL(location.href);
const page = destination.searchParams.get("page");
const key = ["about", "resume", "ai", "contact"].includes(page)
  ? page
  : "resume";
destination.pathname = destination.pathname.replace(
  /portfolio-detail\.html$/,
  `${key}.html`,
);
destination.searchParams.delete("page");
location.replace(destination.href);
