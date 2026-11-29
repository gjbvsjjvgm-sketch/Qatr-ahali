const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const TOKEN = 'nfp_g7qLNSPCmNncFQ8oH6hoqfLUhzfMPSGv3b6e';
const SITE_NAME = 'sadad-chalet-' + Math.random().toString(36).substring(2, 8);

async function main() {
  console.log('Authenticating with Netlify API...');
  
  // 1. List existing sites
  const listRes = await fetch('https://api.netlify.com/api/v1/sites', {
    headers: { Authorization: `Bearer ${TOKEN}` }
  });
  
  if (!listRes.ok) {
    const errText = await listRes.text();
    console.error('Failed to list Netlify sites:', listRes.status, errText);
    process.exit(1);
  }
  
  const sites = await listRes.json();
  let site = sites.find(s => s.name && s.name.startsWith('sadad-chalet'));
  
  if (!site && sites.length > 0) {
    site = sites[0]; // use existing site if available
  }
  
  if (!site) {
    console.log(`Creating new Netlify site (${SITE_NAME})...`);
    const createRes = await fetch('https://api.netlify.com/api/v1/sites', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name: SITE_NAME })
    });
    
    if (!createRes.ok) {
      const errText = await createRes.text();
      console.error('Failed to create Netlify site:', createRes.status, errText);
      process.exit(1);
    }
    site = await createRes.json();
  }
  
  console.log(`Target Netlify Site: ${site.name} (${site.url})`);
  
  // 2. Zip dist directory
  console.log('Zipping dist directory...');
  const distPath = path.resolve('dist');
  if (!fs.existsSync(distPath)) {
    console.error('dist directory not found. Please run npm run build first.');
    process.exit(1);
  }
  
  const zip = new AdmZip();
  zip.addLocalFolder(distPath);
  const zipBuffer = zip.toBuffer();
  
  // 3. Deploy zip
  console.log('Uploading deployment to Netlify...');
  const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${site.id}/deploys`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/zip'
    },
    body: zipBuffer
  });
  
  if (!deployRes.ok) {
    const errText = await deployRes.text();
    console.error('Failed to deploy to Netlify:', deployRes.status, errText);
    process.exit(1);
  }
  
  const deployResult = await deployRes.json();
  console.log('\n========================================');
  console.log('DEPLOYMENT SUCCESSFUL!');
  console.log('Live URL:', deployResult.ssl_url || deployResult.url);
  console.log('Admin URL:', site.admin_url);
  console.log('========================================\n');
}

main().catch(err => {
  console.error('Deployment error:', err);
  process.exit(1);
});
