import { siteURL, projectIds } from '../assets/site.js';
// Case studies live in content/projects.json. Copy is English only.
export const groups = [
 {id:'product',label:'Product research',labelZh:'Product research'},
 {id:'academic',label:'Academic research',labelZh:'Academic research'},
 {id:'build',label:'Built with AI',labelZh:'Built with AI'},
];
let catalog;
function validate(rows) {
 if(!Array.isArray(rows)||rows.length!==projectIds.length)throw Error('Invalid project catalog');
 return rows.map((row,index)=>{
  if(row.id!==projectIds[index]||!groups.some(group=>group.id===row.group)||typeof row.title!=='string'||
   !Array.isArray(row.description)||!Array.isArray(row.facts)||!Array.isArray(row.resources))throw Error('Invalid project record: '+row.id);
  return row;
 });
}
export async function loadProjects() {
 const rows=await (catalog??=fetch(siteURL('content/projects.json'),{cache:'no-cache'})
  .then(response=>{if(!response.ok)throw Error('Project catalog unavailable');return response.json();})
  .then(validate).catch(error=>{catalog=undefined;throw error;}));
 return rows.map(item=>{
  const cover=siteURL(item.cover);
  const figures=(item.figures||[]).map(figure=>({...figure,src:siteURL(figure.src)}));
  return {...item,cover,figures,name:item.title,overviewCover:cover,overviewMonochrome:item.monochrome,gallery:[cover,...figures.map(f=>f.src)],
   media:{[cover]:{width:item.width,height:item.height,note:item.title}}};
 });
}
