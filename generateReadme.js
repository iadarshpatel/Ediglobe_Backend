import fs from "fs";
import path from "path";

const rootDir = './server'; // Only scan files inside the "server" folder

// Function to get all files recursively
const getAllFiles = (dirPath, arrayOfFiles = []) => {
    const files = fs.readdirSync(dirPath);

    files.forEach((file) => {
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
        } else {
            arrayOfFiles.push(fullPath);
        }
    });

    return arrayOfFiles;
};

// Function to generate README content
const generateReadme = () => {
    let readmeContent = `# Project Documentation\n\n## 📂 Server Folder Structure\n\n`;

    // Get all files in "server/" directory
    const allFiles = getAllFiles(rootDir);

    allFiles.forEach((file) => {
        if (file.includes("node_modules") || file.includes(".git")) return;

        // Format file path for README
        const relativePath = file.replace(rootDir, "server");

        readmeContent += `- **${relativePath}**\n`;

        // Read file content
        const fileContent = fs.readFileSync(file, "utf-8");

        // Extract first comment (if any)
        const match = fileContent.match(/\/\*\*[\s\S]*?\*\//) || fileContent.match(/\/\/.*/g);
        if (match) {
            readmeContent += `  \`\`\`\n  ${match[0].replace(/\*/g, "").trim()}\n  \`\`\`\n\n`;
        }
    });

    // Write to README.md in the root directory
    fs.writeFileSync("README.md", readmeContent);
    console.log("✅ README.md has been updated!");
};

// Run the function
generateReadme();
