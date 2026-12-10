const PALETTE={green:'#6d998b',light:'#b4cdb6',dark:'#445d65',pink:'#d996ac',rose:'#f4c5d7',gold:'#eac181',cream:'#fff0dc',wood:'#805849',purple:'#a18bb6'};
const ITEMS={
 water:[[1,6,8,8,'green'],[2,5,7,2,'light'],[2,7,2,5,'light'],[9,6,2,5,'green'],[10,4,2,5,'green'],[11,3,3,3,'light'],[12,2,3,2,'green'],[0,4,2,2,'dark'],[0,5,1,6,'light'],[0,11,2,2,'light'],[4,3,4,2,'dark'],[5,8,2,2,'pink'],[2,13,8,1,'dark']],
 spray:[[4,6,7,9,'purple'],[5,4,4,3,'light'],[4,1,7,3,'pink'],[11,2,3,2,'purple'],[6,4,1,2,'purple'],[5,8,5,4,'cream'],[7,8,2,3,'green'],[5,7,1,6,'rose']],
 heart:[[3,3,4,2,'pink'],[9,3,4,2,'pink'],[1,5,14,5,'pink'],[3,10,10,2,'pink'],[5,12,6,2,'pink'],[7,14,2,1,'wood'],[3,5,3,2,'rose'],[4,7,1,1,'rose'],[12,6,2,4,'#ba7b96']],
 mail:[[0,4,16,10,'wood'],[1,3,14,10,'gold'],[2,4,12,8,'cream'],[2,5,2,1,'gold'],[4,6,2,1,'gold'],[6,7,4,1,'gold'],[10,6,2,1,'gold'],[12,5,2,1,'gold'],[7,8,3,3,'pink']],
 book:[[1,2,13,13,'wood'],[2,1,12,12,'purple'],[3,2,10,10,'#d6bfd2'],[4,3,8,8,'cream'],[6,5,4,4,'pink'],[7,4,2,6,'pink'],[3,13,11,1,'cream'],[1,3,2,10,'#766287']],
 jar:[[4,0,8,2,'gold'],[3,2,10,2,'cream'],[2,4,12,11,'#86a2a3'],[3,4,10,10,'#c1d2bb'],[3,5,1,7,'cream'],[5,8,2,2,'pink'],[8,8,2,2,'pink'],[5,10,5,1,'pink'],[6,11,3,1,'pink'],[3,14,10,1,'cream']],
 flower:[[6,0,4,5,'rose'],[1,4,5,4,'pink'],[10,4,5,4,'pink'],[5,8,6,3,'rose'],[5,4,6,5,'gold'],[7,5,2,2,'cream'],[7,11,2,5,'green'],[3,11,4,2,'light'],[9,13,4,2,'green']],
 leaf:[[7,1,7,3,'light'],[5,4,9,4,'green'],[3,7,8,4,'green'],[2,10,5,3,'green'],[7,4,2,2,'cream'],[5,6,2,2,'light'],[3,8,2,5,'dark'],[1,12,2,3,'dark']],
 butterfly:[[0,1,5,5,'rose'],[1,6,5,4,'pink'],[2,10,4,3,'purple'],[10,1,5,5,'rose'],[9,6,5,4,'pink'],[9,10,4,3,'purple'],[7,5,2,10,'dark'],[5,2,1,3,'dark'],[10,2,1,3,'dark'],[2,3,2,2,'gold'],[11,3,2,2,'gold']],
 sun:[[5,3,6,9,'gold'],[3,5,10,5,'gold'],[6,5,4,4,'cream'],[7,0,2,2,'gold'],[0,7,2,2,'gold'],[14,7,2,2,'gold'],[7,14,2,2,'gold']],
 moon:[[5,1,6,2,'cream'],[3,3,5,2,'cream'],[2,5,4,6,'cream'],[4,11,8,3,'cream'],[6,14,7,1,'gold'],[6,9,2,3,'gold']],
 star:[[7,0,2,5,'gold'],[0,5,16,3,'gold'],[3,8,10,3,'gold'],[3,11,3,3,'gold'],[10,11,3,3,'gold'],[6,5,4,4,'cream']]
};
export function pixelIcon(name){const cells=ITEMS[name];if(!cells)return null;const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');s.setAttribute('viewBox','0 0 16 16');s.setAttribute('aria-hidden','true');s.setAttribute('shape-rendering','crispEdges');s.classList.add('icon');for(const [x,y,w,h,key]of cells){const n=document.createElementNS(ns,'rect');n.setAttribute('x',x);n.setAttribute('y',y);n.setAttribute('width',w);n.setAttribute('height',h);n.setAttribute('fill',PALETTE[key]??key);s.append(n);}return s;}
