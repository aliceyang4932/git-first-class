/* ==========================================================================
   common.js  |  모든 페이지 공통 + 서브 공통 + ABOUT + PORTFOLIO
   - header / footer partial 로드 → 헤더 초기화
   - 모션 줄이기(prefers-reduced-motion) 판단은 이 파일 맨 위에서 한 번만 처리
     → html.is-reduced-motion 클래스 하나로 CSS · JS 가 함께 따름
   - 스크롤 등장(.reveal-item)은 "들어올 때마다" 반복 재생
   ※ 메인 슬라이더 · 메인 물결 타이틀 · TOP 버튼도 이 파일에 포함
   ========================================================================== */


/* --------------------------------------------------------------------------
   Reduced Motion  (맨 위에서 처리 → 아래 모든 코드가 클래스로 판단)
   -------------------------------------------------------------------------- */
/* 테스트 중 OS '동작 줄이기' 설정 무시: true / 운영 시 false 권장 */
const IGNORE_REDUCED_MOTION = true;

(function applyReducedMotion() {
	const prefersReduced = !!(
		window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
	if (prefersReduced && !IGNORE_REDUCED_MOTION) {
		document.documentElement.classList.add('is-reduced-motion');
	}
})();

function isReducedMotion() {
	return document.documentElement.classList.contains('is-reduced-motion');
}

/* 스크롤 이벤트를 프레임당 1번만 실행 (가볍게) */
function rafThrottle(fn) {
	let ticking = false;
	return function () {
		if (ticking) return;
		ticking = true;
		window.requestAnimationFrame(function () {
			ticking = false;
			fn();
		});
	};
}


/* --------------------------------------------------------------------------
   Main Visual Slider
   - 첫 슬라이드 이미지가 로드된 뒤 .is-ready 를 붙여서
     첫 슬라이드도 (1.04 → 1) 줄어드는 애니메이션이 시작되도록 함
   -------------------------------------------------------------------------- */
function initMainVisual() {
	const visual = document.getElementById("mainVisual");
	if (!visual) return;

	const slides = Array.from(visual.querySelectorAll(".main-visual__slide"));
	const prevBtn = visual.querySelector(".main-visual__prev");
	const nextBtn = visual.querySelector(".main-visual__next");
	const toggleBtn = visual.querySelector(".main-visual__toggle");
	const counterEl = document.getElementById("visualCurrent");
	const totalEl = document.getElementById("visualTotal");
	const progressFill = document.getElementById("visualProgressFill");
	const progressBar = visual.querySelector(".main-visual__progress-bar");

	const DURATION = 5000;
	const IMAGE_WAIT_MAX = 1500; // 이미지 로드가 늦어도 이 시간(ms) 뒤에는 시작
	let currentIndex = 0;
	let isPlaying = true;
	let elapsed = 0;
	let lastTime = null;
	let started = false;

	if (totalEl) {
		totalEl.textContent = String(slides.length).padStart(2, "0");
	}

	function updateProgressBar(ratio) {
		const pct = Math.max(0, Math.min(100, ratio * 100));
		if (progressFill) progressFill.style.width = pct + "%";
		if (progressBar) progressBar.setAttribute("aria-valuenow", String(Math.round(pct)));
	}

	function renderSlide(index) {
		currentIndex = (index + slides.length) % slides.length;
		slides.forEach(function (slide, i) {
			slide.classList.toggle("is-active", i === currentIndex);
		});
		if (counterEl) counterEl.textContent = String(currentIndex + 1).padStart(2, "0");
		elapsed = 0;
		updateProgressBar(0);
	}

	function step(timestamp) {
		if (lastTime === null) lastTime = timestamp;
		const delta = timestamp - lastTime;
		lastTime = timestamp;

		if (isPlaying) {
			elapsed += delta;
			if (elapsed >= DURATION) {
				renderSlide(currentIndex + 1);
			} else {
				updateProgressBar(elapsed / DURATION);
			}
		}
		window.requestAnimationFrame(step);
	}

	function setPlayingState(play) {
		isPlaying = play;
		lastTime = performance.now();
		if (toggleBtn) {
			toggleBtn.setAttribute("aria-pressed", String(!isPlaying));
			toggleBtn.setAttribute("aria-label", isPlaying ? "자동 재생 일시정지" : "자동 재생 시작");
			const icon = toggleBtn.querySelector("i");
			if (icon) icon.className = isPlaying ? "xi-pause" : "xi-play";
		}
	}

	/* 첫 화면 시작: .is-ready 를 붙여 줄어드는 애니메이션과 자동 재생을 함께 시작 */
	function startVisual() {
		if (started) return;
		started = true;

		/* 두 프레임 뒤에 클래스를 붙여야 브라우저가 1.04 상태를 먼저 그린 다음 전환을 실행함 */
		window.requestAnimationFrame(function () {
			window.requestAnimationFrame(function () {
				visual.classList.add("is-ready");
				lastTime = null;
				window.requestAnimationFrame(step);
			});
		});
	}

	/* 첫 슬라이드 배경 이미지를 미리 로드한 뒤 시작 (이미지가 뜨기 전에 애니메이션이 끝나는 것 방지) */
	function waitFirstImage() {
		const bg = slides[0] && slides[0].querySelector(".main-visual__bg");
		const bgStyle = bg ? (bg.style.backgroundImage || getComputedStyle(bg).backgroundImage) : "";
		const match = bgStyle.match(/url\(["']?(.*?)["']?\)/);

		if (!match) {
			startVisual();
			return;
		}

		const img = new Image();
		img.onload = startVisual;
		img.onerror = startVisual;
		img.src = match[1];
		if (img.complete) startVisual();

		window.setTimeout(startVisual, IMAGE_WAIT_MAX);
	}

	if (prevBtn) prevBtn.addEventListener("click", function () { renderSlide(currentIndex - 1); });
	if (nextBtn) nextBtn.addEventListener("click", function () { renderSlide(currentIndex + 1); });
	if (toggleBtn) toggleBtn.addEventListener("click", function () { setPlayingState(!isPlaying); });

	renderSlide(0);
	waitFirstImage();
}

/* 이 파일에서 직접 초기화 */
if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", initMainVisual);
} else {
	initMainVisual();
}


/* --------------------------------------------------------------------------
   메인 페이지 : 스크롤하면 바로 light 헤더
   -------------------------------------------------------------------------- */
(function () {
	function updateHeader() {
		var header = document.getElementById('siteHeader');
		if (!header || !document.documentElement.classList.contains('is-main-page')) return;
		header.classList.toggle('is-light', window.scrollY > 0);
	}

	window.addEventListener('scroll', rafThrottle(updateHeader), { passive: true });
	window.addEventListener('load', updateHeader);
	updateHeader();
})();


/* --------------------------------------------------------------------------
   메인 본문 물결 타이틀(.wave-heading) : 들어올 때마다 재생
   -------------------------------------------------------------------------- */
(function () {
	const WAVE_STEP_MS = 35;

	function prepareWaveHeadings(headings) {
		headings.forEach(function (heading) {
			if (heading.dataset.waveReady === "true") return;
			heading.dataset.waveReady = "true";

			const rawText = heading.textContent.trim();
			heading.setAttribute("aria-label", rawText);
			heading.textContent = "";

			const fragment = document.createDocumentFragment();
			let idx = 0;

			Array.from(rawText).forEach(function (ch) {
				const span = document.createElement("span");
				if (ch === " ") {
					span.className = "wave-char wave-char--space";
					span.setAttribute("aria-hidden", "true");
					span.innerHTML = "&nbsp;";
				} else {
					span.className = "wave-char";
					span.setAttribute("aria-hidden", "true");
					span.textContent = ch;
				}
				span.style.setProperty("--wave-delay", (idx * WAVE_STEP_MS) + "ms");
				fragment.appendChild(span);
				idx += 1;
			});

			heading.appendChild(fragment);
		});
	}

	function playWave(el) {
		el.classList.remove("is-wave-active");
		void el.offsetWidth;
		el.classList.add("is-wave-active");
	}

	function resetWave(el) {
		el.classList.remove("is-wave-active");
	}

	function isInViewport(el) {
		const rect = el.getBoundingClientRect();
		const vh = window.innerHeight || document.documentElement.clientHeight;
		return rect.top < vh * 0.92 && rect.bottom > vh * 0.05;
	}

	function initWaveHeadings() {
		const headings = document.querySelectorAll(".wave-heading");
		if (!headings.length) return;

		prepareWaveHeadings(headings);

		function checkAllHeadings() {
			headings.forEach(function (heading) {
				const visible = isInViewport(heading);
				if (visible && heading.dataset.wasVisible !== "true") {
					heading.dataset.wasVisible = "true";
					playWave(heading);
				} else if (!visible && heading.dataset.wasVisible === "true") {
					heading.dataset.wasVisible = "false";
					resetWave(heading);
				}
			});
		}

		window.addEventListener("scroll", rafThrottle(checkAllHeadings), { passive: true });
		window.addEventListener("resize", rafThrottle(checkAllHeadings), { passive: true });
		checkAllHeadings();
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", initWaveHeadings);
	} else {
		initWaveHeadings();
	}
})();


/* --------------------------------------------------------------------------
   Partial Loader
   -------------------------------------------------------------------------- */
async function loadPartial(selector, url) {
	const target = document.querySelector(selector);
	if (!target) return;

	try {
		const response = await fetch(url);
		if (!response.ok) {
			throw new Error(url + ' 로드 실패 (' + response.status + ')');
		}
		target.innerHTML = await response.text();
	} catch (error) {
		console.error(error);
	}
}

/* --------------------------------------------------------------------------
   Header (테마 판별 / 로고 폴백 / 스크롤 상태 / 모바일 메뉴)
   - header.html 이 DOM에 들어온 "뒤"에 호출해야 함
   -------------------------------------------------------------------------- */
function initHeader() {
	const header = document.getElementById('siteHeader');
	if (!header) {
		console.error('#siteHeader 를 찾을 수 없습니다. header.html 로드 실패 여부를 확인하세요.');
		return;
	}

	/* 서브 페이지 영역 유무로 light / dark 자동 판별 */
	const isSubPage = Boolean(
		document.getElementById('subContent') || document.querySelector('.sub-top-banner')
	);
	const headerAttrTheme = header.getAttribute('data-header-theme');
	const theme = isSubPage ? 'light' : (headerAttrTheme || 'dark');

	header.setAttribute('data-header-theme', theme);

	/* 페이지 종류는 <html> 클래스로만 구분 (body 태그에는 아무것도 붙이지 않음 → 라이믹스 대응)
	   CSS 와 짝: html.is-main-page / html.is-sub-page */
	document.documentElement.classList.add(theme === 'dark' ? 'is-main-page' : 'is-sub-page');

	/* 로고 이미지 로드 실패 시 텍스트 폴백 */
	const logoBox = document.getElementById('siteHeaderLogo');
	if (logoBox) {
		const logoImgs = Array.from(logoBox.querySelectorAll('img'));
		const checkBrokenLogo = function () {
			const allBroken =
				logoImgs.length > 0 &&
				logoImgs.every(function (img) {
					return img.classList.contains('is-broken');
				});
			logoBox.classList.toggle('has-img-error', allBroken);
		};
		logoImgs.forEach(function (img) {
			img.addEventListener('error', function () {
				img.classList.add('is-broken');
				checkBrokenLogo();
			});
			img.addEventListener('load', function () {
				img.classList.remove('is-broken');
				checkBrokenLogo();
			});
			if (img.complete && img.naturalWidth === 0) {
				img.classList.add('is-broken');
			}
		});
		checkBrokenLogo();
	}

	const burger = header.querySelector('.site-header__burger');
	const mobileNav = document.getElementById('siteMobileNav');

	function syncScroll() {
		const threshold = theme === 'dark' ? window.innerHeight * 0.65 : 20;
		header.classList.toggle('is-scrolled', window.scrollY > threshold);
	}

	function setMenuOpen(isOpen) {
		header.classList.toggle('is-menu-open', isOpen);
		if (burger) {
			burger.setAttribute('aria-expanded', String(isOpen));
			burger.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
		}
		if (mobileNav) mobileNav.setAttribute('aria-hidden', String(!isOpen));
		/* 배경 스크롤 잠금도 body 가 아닌 html 클래스로 처리 (CSS: html.is-scroll-locked) */
		document.documentElement.classList.toggle('is-scroll-locked', isOpen);
	}

	const onHeaderScroll = rafThrottle(syncScroll);
	window.addEventListener('scroll', onHeaderScroll, { passive: true });
	window.addEventListener('resize', onHeaderScroll, { passive: true });
	syncScroll();

	if (burger) {
		burger.addEventListener('click', function () {
			setMenuOpen(!header.classList.contains('is-menu-open'));
		});
	}

	if (mobileNav) {
		mobileNav.addEventListener('click', function (e) {
			if (e.target === mobileNav || e.target.closest('a')) {
				setMenuOpen(false);
			}
		});
	}

	window.addEventListener('resize', function () {
		if (window.innerWidth > 1024 && header.classList.contains('is-menu-open')) {
			setMenuOpen(false);
		}
	});
}

/* --------------------------------------------------------------------------
   Sub Common (로드 애니메이션 · 스크롤 등장 · sticky 서브내비 · 앵커/필터 탭)
   -------------------------------------------------------------------------- */
function initSubCommon() {
	const pageRoot = document.querySelector('#subContent.sub-content') || document;
	const stickyNav = document.querySelector('.sticky-subnav');
	const reduceMotion = isReducedMotion();
	const getHeaderEl = () => document.getElementById('siteHeader');

	// 1. 로드 애니메이션: html 에 .is-loaded → CSS 의 .is-loaded .sub-anim-load 시작
	requestAnimationFrame(() => {
		document.documentElement.classList.add('is-loaded');
	});

	// 2. 스크롤 등장 애니메이션 (.reveal-item) : 화면에 들어올 때마다 반복
	//    - 들어오면 .is-visible (+ 끝난 뒤 .is-revealed), 완전히 벗어나면 둘 다 제거
	//    - 같은 줄에서 함께 들어오면 순서대로 살짝씩 늦게 (부모에 data-reveal-stagger="초" 가 있으면 그 간격)
	const REVEAL_INITIAL_DELAY = 0.4;   // 페이지 첫 진입 시 배너 모션을 기다리는 시간(초)
	const REVEAL_STEP = 0.07;           // 기본 순차 간격(초)
	const REVEAL_MAX_STEPS = 4;         // 기본 순차 최대 단계
	const REVEAL_DURATION_MS = 850;     // CSS S4 의 transition 시간과 맞춤

	const revealEls = Array.from(pageRoot.querySelectorAll('.reveal-item'));
	if (revealEls.length) {
		if (reduceMotion || !('IntersectionObserver' in window)) {
			revealEls.forEach((el) => el.classList.add('is-visible', 'is-revealed'));
		} else {
			const timers = new WeakMap();
			let isFirstBatch = true;

			const show = (el, delaySec) => {
				clearTimeout(timers.get(el));
				el.style.setProperty('--reveal-delay', `${delaySec}s`);
				el.classList.add('is-visible');
				timers.set(
					el,
					setTimeout(
						() => el.classList.add('is-revealed'),
						delaySec * 1000 + REVEAL_DURATION_MS + 100
					)
				);
			};

			const hide = (el) => {
				clearTimeout(timers.get(el));
				el.style.setProperty('--reveal-delay', '0s');
				el.classList.remove('is-visible', 'is-revealed');
			};

			const byDocumentOrder = (a, b) =>
				a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

			const revealObserver = new IntersectionObserver(
				(entries) => {
					const entering = [];

					entries.forEach((entry) => {
						const el = entry.target;
						const isShown = el.classList.contains('is-visible');
						const rootHeight = entry.rootBounds ? entry.rootBounds.height : window.innerHeight;
						/* 아주 긴 요소(그리드 전체 등)는 비율 대신 보이는 높이로 판단 */
						const enough =
							entry.intersectionRatio >= 0.12 ||
							entry.intersectionRect.height >= rootHeight * 0.3;

						if (entry.isIntersecting && enough && !isShown) {
							entering.push(el);
						} else if (!entry.isIntersecting && isShown) {
							hide(el);
						}
					});

					if (!entering.length) return;
					entering.sort(byDocumentOrder);

					const base = isFirstBatch && window.scrollY < 50 ? REVEAL_INITIAL_DELAY : 0;
					isFirstBatch = false;

					const parentRank = new Map();
					let plainIndex = 0;

					entering.forEach((el) => {
						const parent = el.parentElement;
						const staggerStep = parent ? parseFloat(parent.dataset.revealStagger) : NaN;

						if (!Number.isNaN(staggerStep)) {
							const rank = parentRank.get(parent) || 0;
							parentRank.set(parent, rank + 1);
							show(el, base + rank * staggerStep);
						} else {
							show(el, base + Math.min(plainIndex, REVEAL_MAX_STEPS) * REVEAL_STEP);
							plainIndex += 1;
						}
					});
				},
				{
					threshold: Array.from({ length: 21 }, (_, i) => i / 20),
					rootMargin: '0px 0px -6% 0px'
				}
			);
			revealEls.forEach((el) => revealObserver.observe(el));
		}
	}

	// 3. .sticky-subnav 고정 상태(.is-stuck) 및 앵커 활성 탭 동기화
	const navLinks = Array.from(
		pageRoot.querySelectorAll('.sticky-subnav__link, .tab-pill[href^="#"]')
	);
	const sections = navLinks
		.map((link) => {
			const href = link.getAttribute('href');
			return href && href.startsWith('#') ? pageRoot.querySelector(href) : null;
		})
		.filter(Boolean);

	const getHeaderHeight = () => {
		const headerEl = getHeaderEl();
		return headerEl ? headerEl.getBoundingClientRect().height : 0;
	};

	const getStickyTop = () => {
		if (!stickyNav) return 0;
		const computedTop = parseFloat(getComputedStyle(stickyNav).top);
		return Number.isNaN(computedTop) ? getHeaderHeight() : computedTop;
	};

	const getFixedOffset = () => {
		const subnavHeight = stickyNav ? stickyNav.getBoundingClientRect().height : 0;
		return Math.max(getStickyTop(), getHeaderHeight()) + subnavHeight;
	};

	let isAutoScrolling = false;

	const scrollTabIntoView = (link) => {
		const bar = link.closest('.tab-bar--scroll');
		if (!bar || bar.scrollWidth <= bar.clientWidth) return;

		const barRect = bar.getBoundingClientRect();
		const linkRect = link.getBoundingClientRect();
		const left =
			bar.scrollLeft + (linkRect.left - barRect.left) - (barRect.width - linkRect.width) / 2;
		bar.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
	};

	const setActive = (id) => {
		navLinks.forEach((link) => {
			const isMatch = link.getAttribute('href') === `#${id}`;
			const wasActive = link.classList.contains('is-active');
			link.classList.toggle('is-active', isMatch);
			if (link.hasAttribute('aria-selected')) {
				link.setAttribute('aria-selected', String(isMatch));
			}
			if (isMatch && !wasActive) scrollTabIntoView(link);
		});
	};

	const updateStuck = () => {
		if (!stickyNav) return;
		const rect = stickyNav.getBoundingClientRect();
		const isStuck = rect.top <= getStickyTop() + 1 && window.scrollY > 10;
		stickyNav.classList.toggle('is-stuck', isStuck);
	};

	const updateActive = () => {
		if (isAutoScrolling || !navLinks.length || !sections.length) return;

		const nearBottom =
			window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;

		let activeId = sections[0].id;

		if (nearBottom) {
			activeId = sections[sections.length - 1].id;
		} else {
			const line = getFixedOffset() + 24;
			sections.forEach((sec) => {
				if (sec.getBoundingClientRect().top <= line) {
					activeId = sec.id;
				}
			});
		}

		setActive(activeId);
	};

	const onScrollOrResize = () => {
		updateStuck();
		updateActive();
	};

	const onScrollThrottled = rafThrottle(onScrollOrResize);
	window.addEventListener('scroll', onScrollThrottled, { passive: true });
	window.addEventListener('resize', onScrollThrottled);
	onScrollOrResize();

	// 4. 앵커 탭 링크 클릭 시 매끄러운 스크롤 이동
	let scrollAnimId = null;

	const stopScrollAnim = () => {
		if (scrollAnimId) {
			cancelAnimationFrame(scrollAnimId);
			scrollAnimId = null;
		}
	};

	const cancelAutoScroll = () => {
		stopScrollAnim();
		if (isAutoScrolling) {
			isAutoScrolling = false;
			updateActive();
		}
	};

	['wheel', 'touchstart'].forEach((evt) => {
		window.addEventListener(evt, cancelAutoScroll, { passive: true });
	});

	const smoothScrollTo = (targetY, duration, onDone) => {
		stopScrollAnim();

		const startY = window.scrollY;
		const diff = targetY - startY;

		if (reduceMotion || Math.abs(diff) < 2) {
			window.scrollTo(0, targetY);
			if (onDone) onDone();
			return;
		}

		const startTime = performance.now();
		const easeInOutCubic = (t) =>
			t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

		const step = (now) => {
			const progress = Math.min((now - startTime) / duration, 1);
			window.scrollTo(0, startY + diff * easeInOutCubic(progress));

			if (progress < 1) {
				scrollAnimId = requestAnimationFrame(step);
			} else {
				scrollAnimId = null;
				if (onDone) onDone();
			}
		};

		scrollAnimId = requestAnimationFrame(step);
	};

	navLinks.forEach((link) => {
		link.addEventListener('click', (e) => {
			const targetId = link.getAttribute('href');
			if (!targetId || !targetId.startsWith('#')) return;

			const targetEl = pageRoot.querySelector(targetId);
			if (!targetEl) return;

			e.preventDefault();

			const destination = Math.max(
				0,
				targetEl.getBoundingClientRect().top + window.scrollY - getFixedOffset()
			);

			isAutoScrolling = true;
			setActive(targetId.slice(1));

			smoothScrollTo(destination, 650, () => {
				isAutoScrolling = false;
				onScrollOrResize();
			});
		});
	});

	// 5. 필터 탭 (.tab-pill[data-filter])
	const SCROLL_TO_LIST_ON_FILTER = true;

	const filterTabs = Array.from(pageRoot.querySelectorAll('.tab-pill[data-filter]'));
	if (filterTabs.length) {
		const filterItems = Array.from(pageRoot.querySelectorAll('[data-category]'));

		const applyFilter = (key) => {
			filterTabs.forEach((tab) => {
				const isOn = tab.dataset.filter === key;
				tab.classList.toggle('is-active', isOn);
				tab.setAttribute('aria-pressed', String(isOn));
			});

			filterItems.forEach((item) => {
				const categories = (item.dataset.category || '').split(/\s+/).filter(Boolean);
				item.hidden = !(key === 'all' || categories.includes(key));
			});

			document.dispatchEvent(new CustomEvent('tabfilter', { detail: { filter: key } }));
		};

		const scrollToFilterList = () => {
			if (!stickyNav) return;
			const listEl = stickyNav.nextElementSibling;
			const destination = listEl
				? listEl.getBoundingClientRect().top + window.scrollY - getFixedOffset()
				: stickyNav.getBoundingClientRect().top + window.scrollY - getStickyTop();
			smoothScrollTo(Math.max(0, destination), 650);
		};

		filterTabs.forEach((tab) => {
			tab.addEventListener('click', () => {
				applyFilter(tab.dataset.filter);
				if (SCROLL_TO_LIST_ON_FILTER) scrollToFilterList();
			});
		});
	}

	return { onScrollOrResize };
}

/* --------------------------------------------------------------------------
   About Page : 주소 복사
   -------------------------------------------------------------------------- */
function initAboutPage() {
	const copyBtn = document.getElementById('copyAddressBtn');
	const addressEl = document.getElementById('sideAddressText');
	const feedback = document.getElementById('copyFeedback');
	if (!copyBtn || !addressEl) return;

	copyBtn.addEventListener('click', async () => {
		const address = addressEl.textContent.trim();
		let message = '주소가 복사되었습니다.';

		try {
			await navigator.clipboard.writeText(address);
		} catch (e) {
			/* 클립보드 API를 쓸 수 없는 환경(http 등) */
			const textarea = document.createElement('textarea');
			textarea.value = address;
			document.body.appendChild(textarea);
			textarea.select();
			if (!document.execCommand('copy')) {
				message = '주소를 직접 선택해 복사해 주세요.';
			}
			textarea.remove();
		}

		if (feedback) feedback.textContent = message;
	});
}

/* --------------------------------------------------------------------------
   Portfolio Page (sub1.html)
   -------------------------------------------------------------------------- */
function initPortfolioPage() {
	const grid = document.getElementById('portfolioGrid');
	if (!grid) return;

	const cards = Array.from(grid.querySelectorAll('[data-category]'));
	const headingEl = document.getElementById('categoryHeading');
	const eyebrowEl = document.getElementById('categoryEyebrow');
	const countNumEl = document.getElementById('categoryCountNum');
	const emptyEl = document.getElementById('portfolioEmpty');

	const EYEBROW_MAP = {
		all: 'ALL WORKS',
		homepage: 'HOMEPAGE',
		gui: 'GUI DESIGN',
		graphic: 'GRAPHIC DESIGN',
		blog: 'NAVER BLOG',
		detail: 'DETAIL PAGE',
		etc: 'ETC'
	};

	const update = (filter) => {
		const btn = document.querySelector(`.tab-pill[data-filter="${filter}"]`);
		const label = (btn && (btn.dataset.label || btn.textContent.trim())) || filter;
		const visibleCount = cards.filter((card) => !card.hidden).length;

		if (headingEl) headingEl.textContent = label;
		if (eyebrowEl) eyebrowEl.textContent = EYEBROW_MAP[filter] || filter.toUpperCase();
		if (countNumEl) countNumEl.textContent = String(visibleCount);
		if (emptyEl) emptyEl.hidden = visibleCount !== 0;
	};

	document.addEventListener('tabfilter', (e) => update(e.detail.filter));

	const activeBtn = document.querySelector('.tab-pill[data-filter].is-active');
	update(activeBtn ? activeBtn.dataset.filter : 'all');
}

/* --------------------------------------------------------------------------
   TOP 버튼 : 없으면 자동으로 만들고, 스크롤하면 나타나며,
              푸터에 닿으면 푸터 위에서 멈추고, 누르면 맨 위로
   -------------------------------------------------------------------------- */
function initTopButton() {
	const SHOW_AFTER = 300;   /* 이만큼(px) 내려가면 버튼 표시 */

	let btn = document.getElementById('btnGoTop');
	if (!btn) {
		btn = document.createElement('button');
		btn.type = 'button';
		btn.id = 'btnGoTop';
		btn.className = 'btn-top';
		btn.setAttribute('aria-label', '맨 위로');
		btn.innerHTML = '<i class="xi-angle-up" aria-hidden="true"></i><span class="btn-top__text">TOP</span>';
		document.body.appendChild(btn);
	}

	const update = () => {
		btn.classList.toggle('is-visible', window.scrollY > SHOW_AFTER);

		/* 푸터가 화면에 보이는 높이만큼 버튼을 위로 올림 */
		const footer = document.querySelector('.site-footer');
		const lift = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
		btn.style.setProperty('--btn-top-lift', lift + 'px');
	};

	const onScroll = rafThrottle(update);
	window.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', onScroll);
	window.addEventListener('load', update);
	update();

	btn.addEventListener('click', () => {
		window.scrollTo({ top: 0, behavior: isReducedMotion() ? 'auto' : 'smooth' });
	});
}

/* --------------------------------------------------------------------------
   Init
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', async function () {
	await Promise.all([
		loadPartial('#header-slot', 'header.html'),
		loadPartial('#footer-slot', 'footer.html')
	]);

	try {
		initHeader();
	} catch (error) {
		console.error('[initHeader] 실행 중 오류:', error);
	}

	let subApi = null;
	try {
		subApi = initSubCommon();
	} catch (error) {
		console.error('[initSubCommon] 실행 중 오류:', error);
	}

	try {
		initAboutPage();
	} catch (error) {
		console.error('[initAboutPage] 실행 중 오류:', error);
	}

	try {
		initPortfolioPage();
	} catch (error) {
		console.error('[initPortfolioPage] 실행 중 오류:', error);
	}

	try {
		initTopButton();
	} catch (error) {
		console.error('[initTopButton] 실행 중 오류:', error);
	}

	if (subApi && typeof subApi.onScrollOrResize === 'function') {
		subApi.onScrollOrResize();
	}
});