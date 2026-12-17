const slides = [...document.querySelectorAll('.slide')];
const previousButton = document.querySelector('#previous');
const nextButton = document.querySelector('#next');
const slideNumber = document.querySelector('#slideNumber');
let currentIndex = 0;

function showSlide(index) {
  currentIndex = Math.max(0, Math.min(slides.length - 1, index));
  slides.forEach((slide, slideIndex) => {
    const active = slideIndex === currentIndex;
    slide.hidden = !active;
    slide.classList.toggle('active', active);
  });
  slideNumber.textContent = String(currentIndex + 1);
  previousButton.disabled = currentIndex === 0;
  nextButton.disabled = currentIndex === slides.length - 1;
}

previousButton.addEventListener('click', () => showSlide(currentIndex - 1));
nextButton.addEventListener('click', () => showSlide(currentIndex + 1));

document.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showSlide(currentIndex - 1);
  if (event.key === 'ArrowRight') showSlide(currentIndex + 1);
  if (event.key === 'Home') showSlide(0);
  if (event.key === 'End') showSlide(slides.length - 1);
});

showSlide(0);
