
import { createApp } from "./app.js";

const PORT = process.env.PORT || 5000;

const app = createApp();

app.listen(PORT, "0.0.0.0", () => {
  console.log(`TaskFlow API running at http://localhost:${PORT}`);
});
