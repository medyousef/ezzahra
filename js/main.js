/* Café Ezzahra */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const marquer = (el, actif, valeur) => actif ? el.setAttribute('aria-current', valeur) : el.removeAttribute('aria-current');

$('#annee').textContent = new Date().getFullYear();

/* Navigation */
{
	const nav = $('#nav');
	const toggle = $('.nav__toggle');
	const onScroll = () => nav.classList.toggle('est-fixe', scrollY > 30);
	addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	const setMenu = open => {
		nav.classList.toggle('est-ouvert', open);
		toggle.setAttribute('aria-expanded', open);
		toggle.textContent = open ? 'Fermer' : 'Menu';
	};
	toggle.addEventListener('click', () => setMenu(!nav.classList.contains('est-ouvert')));
	addEventListener('keydown', e => {
		if (e.key !== 'Escape' || !nav.classList.contains('est-ouvert')) return;
		setMenu(false);
		toggle.focus();
	});

	const links = $$('.nav__links a');
	links.forEach(a => a.addEventListener('click', () => setMenu(false)));
	const spy = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
		if (!isIntersecting) return;
		links.forEach(a => marquer(a, a.hash === `#${target.id}`, 'true'));
	}), { rootMargin: '-45% 0px -50% 0px' });
	$$('main > section[id]').forEach(s => spy.observe(s));
}

/* Film de l'atelier : chargé à l'approche, lu seulement à l'écran, découpé en étapes */
{
	const video = $('.atelier video');
	const bouton = $('.film__bouton');
	const etapes = $$('.etapes button');
	const debuts = etapes.map(b => +b.dataset.debut);
	let enPause = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let image = 0;

	const charger = () => { if (!video.src) video.src = video.dataset.src; };
	const lire = () => { charger(); video.play().catch(() => {}); };

	const suivre = () => {
		const t = video.currentTime;
		etapes.forEach((b, i) => {
			const fin = debuts[i + 1] ?? (video.duration || Infinity);
			const avance = Math.min(1, Math.max(0, (t - debuts[i]) / (fin - debuts[i])));
			b.style.setProperty('--avance', avance);
			marquer(b, t >= debuts[i] && t < fin, 'step');
		});
	};
	const boucle = () => { suivre(); image = requestAnimationFrame(boucle); };

	video.addEventListener('play', () => { bouton.textContent = 'Pause'; cancelAnimationFrame(image); boucle(); });
	video.addEventListener('pause', () => { bouton.textContent = 'Lecture'; cancelAnimationFrame(image); });
	video.addEventListener('seeked', suivre);

	bouton.addEventListener('click', () => {
		enPause = !video.paused;
		if (enPause) video.pause(); else lire();
	});

	etapes.forEach((b, i) => b.addEventListener('click', () => {
		const aller = () => { video.currentTime = debuts[i] + 0.05; };
		charger();
		if (video.readyState) aller();
		else video.addEventListener('loadedmetadata', aller, { once: true });
		enPause = false;
		lire();
	}));

	const visible = new IntersectionObserver(([e]) => {
		if (!e.isIntersecting) video.pause();
		else if (!enPause) lire();
	}, { threshold: 0.2 });
	visible.observe(video);
}

/* Formulaire : envoi sans quitter la page */
{
	const form = $('#contact-form');
	const statut = $('.form__statut');
	const envoyer = $('button[type=submit]', form);
	const texte = envoyer.textContent;

	form.addEventListener('submit', async e => {
		e.preventDefault();
		if (form.elements._honey.value) return;
		envoyer.disabled = true;
		envoyer.textContent = 'Envoi en cours…';
		statut.className = 'form__statut';
		statut.textContent = '';
		try {
			const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
			if (!res.ok) throw new Error(res.status);
			form.reset();
			statut.textContent = 'Merci ! Votre message a bien été envoyé. Nous vous répondrons rapidement.';
		} catch {
			statut.classList.add('erreur');
			statut.textContent = 'L’envoi n’a pas abouti. Réessayez ou appelez-nous au 74 682 009.';
		} finally {
			envoyer.disabled = false;
			envoyer.textContent = texte;
		}
	});
}
