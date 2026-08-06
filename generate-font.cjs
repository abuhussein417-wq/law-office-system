const fs = require("fs");

const font = fs.readFileSync(
  "./src/assets/fonts/Cairo-Regular.ttf"
);

fs.writeFileSync(
  "./src/utils/cairo-base64.txt",
  font.toString("base64")
);

console.log("DONE");
console.log(font.length);