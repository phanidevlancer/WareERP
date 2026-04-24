const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

walkDir('/Users/phanindradurga/Desktop/WorkSpace/Nextjs/ERP/apps/web/src/app/(dashboard)', function(filePath) {
  if (filePath.endsWith('.tsx')) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Replace 'font-medium text-muted-foreground' with 'label-caps text-muted-foreground' in <th> elements
    // The safest way is to replace className="..." inside <th> tags.
    // We can just globally replace `font-medium text-muted-foreground` if it's near `<th` or `th `.
    
    // A simpler replacement:
    if (content.includes('<th ')) {
      content = content.replace(/(<th [^>]*className="[^"]*)font-medium([^"]*")([^>]*>)/g, '$1label-caps$2$3');
    }
    
    fs.writeFileSync(filePath, content, 'utf8');
  }
});
console.log('Updated table headers.');
