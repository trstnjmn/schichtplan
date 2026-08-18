import fs from "fs";
const content = fs.readFileSync("app/components/OnboardingModal.tsx", "utf8");
const re = /\bt\("([^"]+)"\)/g;
let m;
while ((m = re.exec(content)) !== null) {
  console.log(m[1]);
}
