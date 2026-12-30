import "./env"; // must stay first
import { createApp } from "./app";

const PORT = Number(process.env.PORT ?? 4000);

createApp().listen(PORT, () => {
  console.log(`CampusEats API running on http://localhost:${PORT}/api`);
});
