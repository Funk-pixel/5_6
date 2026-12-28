'use strict';
const $=s=>document.querySelector(s);
const cardsRestaurants=$('.cards-restaurants'),cardsMenu=$('.cards-menu');
let partners=[],login=localStorage.getItem('deliveryFoodLogin')||'',requestId=0;
const cart=new Map();
const inputSearch=$('#search');
let searchTimer;
async function getData(url){const response=await fetch(url);if(!response.ok)throw new Error('Помилка завантаження '+url+': '+response.status);return await response.json();}
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function info({stars,price,kitchen}){return '<span class="rating">★ '+escape(stars)+'</span><span>від '+escape(price)+' ₴</span><span>'+escape(kitchen)+'</span>';}
function createCardRestaurant({image,kitchen,name,price,products,stars,time_of_delivery}){
const card=document.createElement('a');card.className='card card-restaurant';card.href='#menu';card.dataset.products=products;
card.innerHTML='<img class="card-image" src="'+escape(image)+'" alt="'+escape(name)+'"><div class="card-text"><div class="card-heading"><h3 class="card-title">'+escape(name)+'</h3><span class="card-tag">'+escape(time_of_delivery)+' хвилин</span></div><div class="card-info">'+info({stars,price,kitchen})+'</div></div>';cardsRestaurants.append(card);}
function createCardGood({description,id,image,name,price,restaurantName}){const card=document.createElement('div');card.className='card';card.innerHTML='<img class="card-image" src="'+escape(image)+'" alt="'+escape(name)+'"><div class="card-text"><h3 class="card-title">'+escape(name)+'</h3>'+(restaurantName?'<p class="card-restaurant-name">'+escape(restaurantName)+'</p>':'')+'<p class="ingredients">'+escape(description)+'</p><div class="card-buttons"><button>У кошик</button><strong>'+escape(price)+' ₴</strong></div></div>';card.querySelector('button').onclick=()=>{if(!login){openAuth();return;}const item=cart.get(id)||{name,price,count:0};item.count++;cart.set(id,item);renderCart();};cardsMenu.append(card);}
function renderRestaurants(){cardsRestaurants.replaceChildren();partners.forEach(createCardRestaurant);}
function showMenu(title,details=''){
cardsMenu.replaceChildren();$('.restaurant-title').textContent=title;
$('.restaurant-info').textContent=details;
$('.container-promo').hidden=true;$('.restaurants').hidden=true;$('.menu').hidden=false;
$('.menu .heading').append(inputSearch);
}
function clearSearchError(){
clearTimeout(searchTimer);inputSearch.classList.remove('search-invalid');inputSearch.removeAttribute('aria-invalid');
}
function searchGoods(event){
if(event.key!=='Enter'||event.isComposing)return;
event.preventDefault();
clearSearchError();
const value=inputSearch.value.trim();
if(!value){
inputSearch.value='';
inputSearch.classList.add('search-invalid');inputSearch.setAttribute('aria-invalid','true');
searchTimer=setTimeout(clearSearchError,1500);
return;
}
console.log('Пошуковий запит:',value);
const query=value.toLowerCase();
const current=++requestId;
showMenu('Результати пошуку','Різна кухня');
$('#status').textContent='Пошук страв...';
getData('./db/partners.json')
.then(data=>Promise.all(data.map(partner=>getData('./db/'+partner.products)
.then(goods=>goods.map(item=>({...item,restaurantName:partner.name}))))))
.then(menus=>{
if(current!==requestId)return;
const resultSearch=menus.flat().filter(item=>item.name.toLowerCase().includes(query));
resultSearch.forEach(createCardGood);
$('#status').textContent=resultSearch.length?'Знайдено страв: '+resultSearch.length:'За запитом «'+value+'» нічого не знайдено.';
})
.catch(error=>{if(current===requestId)$('#status').textContent='Не вдалося виконати пошук. '+error.message;});
window.scrollTo(0,0);
}
async function openGoods(event){const card=event.target.closest('.card-restaurant');if(!card)return;event.preventDefault();if(!login){openAuth();return;}
const restaurant=partners.find(r=>r.products===card.dataset.products);if(!restaurant)return;
const current=++requestId;showMenu(restaurant.name);$('.restaurant-info').innerHTML=info(restaurant);$('#status').textContent='Завантаження меню...';
try{const data=await getData('./db/'+restaurant.products);if(current!==requestId)return;data.forEach(createCardGood);$('#status').textContent='';}
catch(error){if(current===requestId)$('#status').textContent=error.message;}window.scrollTo(0,0);}
function showRestaurants(){requestId++;clearSearchError();inputSearch.value='';$('.restaurants .heading').append(inputSearch);$('.container-promo').hidden=false;$('.restaurants').hidden=false;$('.menu').hidden=true;$('#status').textContent='';renderRestaurants();}
function renderAuth(){$('#user').textContent=login;$('#auth').hidden=!!login;$('#logout').hidden=!login;$('#cart').hidden=!login;}
function openAuth(){document.querySelectorAll('#loginForm input').forEach(x=>x.classList.remove('invalid'));$('#authDialog').showModal();}
$('#auth').onclick=openAuth;$('#loginForm').onsubmit=e=>{e.preventDefault();const inputs=[$('#login'),$('#password')];inputs.forEach(x=>x.classList.toggle('invalid',!x.value.trim()));if(inputs.some(x=>!x.value.trim()))return;login=inputs[0].value.trim();localStorage.setItem('deliveryFoodLogin',login);$('#authDialog').close();e.target.reset();renderAuth();};
$('#logout').onclick=()=>{login='';localStorage.removeItem('deliveryFoodLogin');cart.clear();renderCart();renderAuth();showRestaurants();};
function renderCart(){const box=$('#cartItems');box.replaceChildren();let total=0,count=0;for(const [id,item] of cart){total+=item.price*item.count;count+=item.count;const row=document.createElement('div');row.className='food-row';row.innerHTML='<span>'+escape(item.name)+'</span><button>-</button><span>'+item.count+'</span><button>+</button>';const [minus,plus]=row.querySelectorAll('button');minus.onclick=()=>{if(--item.count===0)cart.delete(id);renderCart();};plus.onclick=()=>{item.count++;renderCart();};box.append(row);}$('#total').textContent='Разом: '+total+' ₴';$('#cart').textContent='Кошик ('+count+')';}
$('#cart').onclick=()=>{renderCart();$('#cartDialog').showModal();};$('#clear').onclick=()=>{cart.clear();renderCart();};$('#order').onclick=()=>{if(cart.size){alert('Демонстраційне замовлення оформлено');cart.clear();renderCart();$('#cartDialog').close();}};
document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d)d.close();});});
cardsRestaurants.addEventListener('click',openGoods);$('#back').onclick=showRestaurants;$('.logo').onclick=e=>{e.preventDefault();showRestaurants();};inputSearch.addEventListener('keydown',searchGoods);inputSearch.addEventListener('input',clearSearchError);
renderAuth();renderCart();getData('./db/partners.json').then(data=>{partners=data;renderRestaurants();}).catch(error=>{$('#status').textContent=error.message;});
