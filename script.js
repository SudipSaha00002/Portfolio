const navs = document.querySelectorAll('.nav-list li');
const cube = document.querySelector('.box');
const sections = document.querySelectorAll('.section');
const resumeLists = document.querySelectorAll('.resume-list');
const resumeBoxs = document.querySelectorAll('.resume-box');
const portfolioLists = document.querySelectorAll('.portfolio-list');
const portfolioBoxs = document.querySelectorAll('.portfolio-box');
// [CHANGE #1]: Added selectors for in-page section jump buttons, project filters, and contact form feedback
const navJumpLinks = document.querySelectorAll('.nav-jump');
const filterBtns = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');
const contactForm = document.getElementById('contact-form');
const formStatus = document.getElementById('form-status');
// [/CHANGE #1]

// Particle Systems Manager
const particleSystems = new Map();

// [CHANGE #6]: Fixed particle canvas sizing (clientWidth/clientHeight + HiDPI), stopped duplicate animation loops, prevented edge sticking/cursor clumping, and scaled constellation density
function createParticleSystem(section) {
    const canvas = section.querySelector('.particle-canvas');
    if (!canvas) {
        console.error('No particle-canvas found in section:', section);
        return { start: () => {}, stop: () => {} };
    }
    const ctx = canvas.getContext('2d');
    let animationFrameId = null;
    let isRunning = false;
    let logicalWidth = 0;
    let logicalHeight = 0;

    const updateCanvasSize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        logicalWidth = section.clientWidth || window.innerWidth;
        logicalHeight = section.clientHeight || window.innerHeight;
        canvas.width = Math.max(1, Math.floor(logicalWidth * dpr));
        canvas.height = Math.max(1, Math.floor(logicalHeight * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        canvas.style.top = `${section.scrollTop}px`;
    };
    updateCanvasSize();

    const mouse = {
        x: undefined,
        y: undefined,
        radius: 150
    };

    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * logicalWidth;
            this.y = Math.random() * logicalHeight;
            this.size = Math.random() * 2 + 1.1;
            this.speedX = (Math.random() - 0.5) * 0.8;
            this.speedY = (Math.random() - 0.5) * 0.8;
            if (Math.abs(this.speedX) < 0.12) this.speedX = this.speedX < 0 ? -0.18 : 0.18;
            if (Math.abs(this.speedY) < 0.12) this.speedY = this.speedY < 0 ? -0.18 : 0.18;
            // [IDEA #6]: Adapt particle palette to current Night/Day theme
            const isLight = document.body.classList.contains('light-theme');
            this.color = Math.random() > 0.5
                ? (isLight ? 'rgba(37, 99, 235, 0.55)' : 'rgba(59, 130, 246, 0.8)')
                : (isLight ? 'rgba(147, 51, 234, 0.55)' : 'rgba(168, 85, 247, 0.8)');
            // [/IDEA #6]
        }

        draw() {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;

            if (mouse.x !== undefined && mouse.y !== undefined) {
                const dx = mouse.x - this.x;
                const dy = mouse.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance > 32 && distance < mouse.radius) {
                    this.x += dx * 0.008;
                    this.y += dy * 0.008;
                } else if (distance > 0 && distance <= 32) {
                    this.x -= (dx / distance) * 0.9;
                    this.y -= (dy / distance) * 0.9;
                }
            }

            if (this.x <= 0) {
                this.x = 0;
                this.speedX = Math.abs(this.speedX);
            } else if (this.x >= logicalWidth) {
                this.x = logicalWidth;
                this.speedX = -Math.abs(this.speedX);
            }

            if (this.y <= 0) {
                this.y = 0;
                this.speedY = Math.abs(this.speedY);
            } else if (this.y >= logicalHeight) {
                this.y = logicalHeight;
                this.speedY = -Math.abs(this.speedY);
            }

            this.draw();
        }
    }

    let particles = [];
    const init = () => {
        particles = [];
        const area = logicalWidth * logicalHeight;
        const count = Math.min(85, Math.max(35, Math.floor(area / 16000)));
        for (let i = 0; i < count; i++) {
            particles.push(new Particle());
        }
    };

    const connect = () => {
        const isLight = document.body.classList.contains('light-theme');
        const linkMax = 115;
        const mouseMax = 135;

        for (let a = 0; a < particles.length; a++) {
            for (let b = a + 1; b < particles.length; b++) {
                const dx = particles[a].x - particles[b].x;
                const dy = particles[a].y - particles[b].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < linkMax) {
                    const alpha = (1 - distance / linkMax) * (isLight ? 0.35 : 0.48);
                    ctx.strokeStyle = isLight
                        ? `rgba(124, 58, 237, ${alpha})`
                        : `rgba(168, 85, 247, ${alpha})`;
                    ctx.lineWidth = 0.6;
                    ctx.beginPath();
                    ctx.moveTo(particles[a].x, particles[a].y);
                    ctx.lineTo(particles[b].x, particles[b].y);
                    ctx.stroke();
                }
            }
            if (mouse.x !== undefined && mouse.y !== undefined) {
                const dx = particles[a].x - mouse.x;
                const dy = particles[a].y - mouse.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < mouseMax) {
                    const alpha = (1 - distance / mouseMax) * (isLight ? 0.5 : 0.7);
                    ctx.strokeStyle = isLight
                        ? `rgba(37, 99, 235, ${alpha})`
                        : `rgba(59, 130, 246, ${alpha})`;
                    ctx.lineWidth = 0.85;
                    ctx.beginPath();
                    ctx.moveTo(particles[a].x, particles[a].y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();
                }
            }
        }
    };

    const animate = () => {
        if (!isRunning || !section.classList.contains('active')) {
            isRunning = false;
            animationFrameId = null;
            return;
        }
        ctx.clearRect(0, 0, logicalWidth, logicalHeight);
        for (let i = 0; i < particles.length; i++) {
            particles[i].update();
        }
        connect();
        animationFrameId = requestAnimationFrame(animate);
    };

    const handleMouseMove = (e) => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 20 || rect.height < 20) return;
        mouse.x = ((e.clientX - rect.left) / rect.width) * logicalWidth;
        mouse.y = ((e.clientY - rect.top) / rect.height) * logicalHeight;
    };

    const handleMouseLeave = () => {
        mouse.x = undefined;
        mouse.y = undefined;
    };

    const handleScroll = () => {
        canvas.style.top = `${section.scrollTop}px`;
    };

    const handleResize = () => {
        updateCanvasSize();
        init();
    };

    const stop = () => {
        isRunning = false;
        if (animationFrameId !== null) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        section.removeEventListener('mousemove', handleMouseMove);
        section.removeEventListener('mouseleave', handleMouseLeave);
        section.removeEventListener('scroll', handleScroll);
        window.removeEventListener('resize', handleResize);
    };

    return {
        start: () => {
            stop();
            updateCanvasSize();
            init();
            // [CHANGE #5]: Listen for mousemove on section instead of canvas since .particle-canvas uses pointer-events: none
            section.addEventListener('mousemove', handleMouseMove);
            section.addEventListener('mouseleave', handleMouseLeave);
            // [/CHANGE #5]
            section.addEventListener('scroll', handleScroll, { passive: true });
            window.addEventListener('resize', handleResize);
            isRunning = true;
            animate();
        },
        stop
    };
}
// [/CHANGE #6]

function initParticles() {
    sections.forEach((section, index) => {
        if (!particleSystems.has(index)) {
            const system = createParticleSystem(section);
            particleSystems.set(index, system);
        }
    });
}

// [CHANGE #2]: Extracted reusable navigateToSection() helper for nav clicks and CTA jump buttons
function navigateToSection(idx) {
    if (idx < 0 || idx >= sections.length) return;
    document.querySelector('.nav-list li.active')?.classList.remove('active');
    document.querySelector('.section.active')?.classList.remove('active');
    navs[idx]?.classList.add('active');
    sections[idx].classList.add('active');
    cube.style.transform = `rotateY(${idx * -90}deg)`;
    particleSystems.forEach((system, key) => {
        if (key === idx) system.start();
        else system.stop();
    });
    const arrSecs = Array.from(sections).slice(1, -1);
    if (arrSecs.some(sec => sec.classList.contains('active'))) {
        sections[4].classList.add('action-contact');
    } else {
        sections[4].classList.remove('action-contact');
    }
}

navs.forEach((nav, idx) => {
    nav.addEventListener('click', () => navigateToSection(idx));
});

navJumpLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
        const targetIdx = Number(link.dataset.section);
        if (!Number.isNaN(targetIdx)) {
            e.preventDefault();
            navigateToSection(targetIdx);
        }
    });
});
// [/CHANGE #2]

resumeLists.forEach((list, idx) => {
    list.addEventListener('click', () => {
        document.querySelector('.resume-list.active').classList.remove('active');
        document.querySelector('.resume-box.active').classList.remove('active');
        // console.log('Resume tab clicked:', idx);
        // resumeLists.forEach(l => l.classList.remove('active'));
        // resumeBoxs.forEach(b => b.classList.remove('active'));
        list.classList.add('active');
        resumeBoxs[idx].classList.add('active');
    });
});

portfolioLists.forEach((list, idx) => {
    list.addEventListener('click', () => {
        document.querySelector('.portfolio-list.active').classList.remove('active');
        document.querySelector('.portfolio-box.active').classList.remove('active');
        // console.log('Portfolio tab clicked:', idx);
        // portfolioLists.forEach(l => l.classList.remove('active'));
        // portfolioBoxs.forEach(b => b.classList.remove('active'));
        list.classList.add('active');
        portfolioBoxs[idx].classList.add('active');
    });
});

// [CHANGE #3]: Added portfolio category filtering (All, AI & Research, Systems & Security, Web & Mobile, Embedded & Games)
filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelector('.filter-btn.active')?.classList.remove('active');
        btn.classList.add('active');
        const category = btn.dataset.filter;
        projectCards.forEach((card) => {
            const matches = category === 'all' || card.dataset.category === category;
            card.classList.toggle('hidden', !matches);
        });
    });
});
// [/CHANGE #3]

// [CHANGE #4]: Added contact form submit handler with FormSubmit AJAX delivery when hosted and mailto fallback
if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('contact-name')?.value.trim() || '';
        const email = document.getElementById('contact-email')?.value.trim() || '';
        const phone = document.getElementById('contact-phone')?.value.trim() || '';
        const subject = document.getElementById('contact-subject')?.value.trim() || 'Portfolio Inquiry';
        const message = document.getElementById('contact-message')?.value.trim() || '';
        const submitBtn = contactForm.querySelector('button[type="submit"]');

        const openMailtoFallback = () => {
            const bodyLines = [
                `Name: ${name}`,
                `Email: ${email}`,
                phone ? `Phone: ${phone}` : null,
                '',
                message
            ].filter((line) => line !== null).join('\n');

            const mailtoUrl = `mailto:sudipsaha00002@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines)}`;
            window.location.href = mailtoUrl;

            if (formStatus) {
                formStatus.textContent = 'Opening your email client to send the message to sudipsaha00002@gmail.com.';
            }
            contactForm.reset();
        };

        if (window.location.protocol === 'file:') {
            openMailtoFallback();
            return;
        }

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Sending...';
        }
        if (formStatus) {
            formStatus.textContent = 'Sending your message...';
        }

        try {
            const response = await fetch('https://formsubmit.co/ajax/sudipsaha00002@gmail.com', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone: phone || 'Not provided',
                    _subject: `[Portfolio] ${subject}`,
                    message
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            if (formStatus) {
                formStatus.textContent = 'Message sent! Thank you for reaching out — I will reply shortly.';
            }
            contactForm.reset();
        } catch {
            openMailtoFallback();
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send Message';
            }
        }
    });
}
// [/CHANGE #4]

// [IDEA #1]: Added rotating typewriter role effect on Home section
function initTypedRole() {
    const target = document.getElementById('typed-role-text');
    if (!target) return;

    const roles = [
        'AI/ML Researcher',
        'Systems & Compiler Developer',
        'Full-Stack Engineer',
        'Embedded Robotics Builder'
    ];

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        target.textContent = roles[0];
        return;
    }

    let roleIdx = 0;
    let charIdx = roles[0].length;
    let isDeleting = true;

    const tick = () => {
        const current = roles[roleIdx];
        if (isDeleting) {
            charIdx--;
            target.textContent = current.slice(0, charIdx);
            if (charIdx <= 0) {
                isDeleting = false;
                roleIdx = (roleIdx + 1) % roles.length;
                setTimeout(tick, 350);
                return;
            }
            setTimeout(tick, 45);
        } else {
            charIdx++;
            target.textContent = current.slice(0, charIdx);
            if (charIdx >= current.length) {
                isDeleting = true;
                setTimeout(tick, 1800);
                return;
            }
            setTimeout(tick, 80);
        }
    };

    setTimeout(tick, 1800);
}
// [/IDEA #1]

// [IDEA #5]: Interactive Project Case-Study Modal data and handlers
const PROJECT_DETAILS = {
    'Federated Clinical Risk Calibration': {
        highlights: [
            'Formalized inter-client calibration drift where non-IID clinical sites match accuracy yet output conflicting risk probabilities.',
            'Designed a periodic consensus protocol over a shared non-sensitive reference cohort with a Bernoulli KL-divergence stability objective.',
            'Evaluated across 5 seeds under Dirichlet non-IID partitioning and synthetic site heterogeneity (paper under blind review).'
        ]
    },
    'RTOS Sensor Data Compression': {
        highlights: [
            'Conducted in collaboration with Samsung R&D via the Department of CSE, BUET.',
            'Combined Pattern Substitution with a Pretrained Dictionary and Huffman Coding for ~1 KB wearable sensor packets.',
            'Achieved 20–30% lossless compression ratio while staying strictly under a 4 KB RAM budget (paper submitted).'
        ]
    },
    'Temporal Signals in Document Triage': {
        highlights: [
            'Evaluated whether publication recency predicts relevance across multi-round biomedical retrieval benchmarks.',
            'Separated apparent topic-level growth confounds from document-level triage signal across 10–50% assessment budgets.',
            'Compared linear logistic regression and gradient-boosted trees in reproducible Python pipelines (paper under blind review).'
        ]
    },
    'Skin Cancer Detection': {
        highlights: [
            'Fused dermoscopic lesion imagery with 42 patient clinical features using PyTorch Lightning and Hydra configurations.',
            'Trained 5-fold patient-level cross-validation models and stacked out-of-fold predictions with LightGBM, XGBoost, and CatBoost.',
            'Exported INT8 quantized ONNX artifacts and deployed an interactive Gradio demo on Hugging Face Spaces.'
        ]
    },
    'Indirect Prompt Injection via RAG': {
        highlights: [
            'Built an evaluation lab testing indirect prompt injection payloads and C2 exfiltration against an employee RAG agent.',
            'Benchmarked defense strategies including Spotlighting and NB-TPG using Attack Success Rate (ASR), Poison@1, and tool block rates.',
            'Implemented full FastAPI backend, React test UI, and automated pytest benchmark suites with local Ollama inference.'
        ]
    },
    'C-Like Compiler & 8086 ICG': {
        highlights: [
            'Implemented a 4-phase compiler: chained scoped Symbol Table comparing 5 hash functions (SDBM, DJB2, PR, FNV-1a, Jenkins).',
            'Built lexical analysis in Flex and syntax/semantic parsing using ANTLR4.',
            'Generated 8086 assembly via Java AST visitors with a two-pass peephole optimizer removing redundant instructions.'
        ]
    },
    'xv6 Kernel & OS Sessional': {
        highlights: [
            'Automated submission grading and metric collection via Bash scripting with regex parsing.',
            'Extended the xv6-riscv kernel with custom system calls and scheduling patches.',
            'Implemented POSIX thread IPC synchronization exercises in C.'
        ]
    },
    'Computer Networks & IoT Suite': {
        highlights: [
            'Built an IoT MQTT LED controller connecting embedded clients over publish-subscribe messaging.',
            'Configured and evaluated NS-3 network protocol simulations.',
            'Developed a multi-threaded Java socket file-sharing platform supporting concurrent client transfers.'
        ]
    },
    'Linkify Supply Chain': {
        highlights: [
            'Designed a PostgreSQL-backed supply chain web platform supporting Retailer, Warehouse Manager, Production Manager, and Supplier roles.',
            'Implemented product catalog browsing, cart/order lifecycle control, and transparent invoice tracking.',
            'Built full-stack React.js frontend with Node.js/Express REST backend deployed on Netlify and Render.'
        ]
    },
    'Information System Design': {
        highlights: [
            'Modeled a full Facebook-scale social platform across BPMN, Use Case, Class, Collaboration, Sequence, and State diagrams.',
            'Created UI/UX wireframes and documented a complete OpenAPI 3.0 REST specification viewable in Swagger UI.'
        ]
    },
    'Vyas Robot & Companion App': {
        highlights: [
            'Engineered an ATmega32 hardware robot (QTR-8A sensor array, TB6612FNG motor driver) executing QR/strategy card game moves.',
            'Implemented real-time sensor calibration, line tracking, junction detection, and Bluetooth/USART control in AVR C++.',
            'Paired the firmware with a cross-platform Expo / React Native companion mobile app.'
        ]
    },
    'Chain Reaction AI Game': {
        highlights: [
            'Built a cross-platform Flutter & Dart strategy game supporting Pass & Play, Vs. AI, and AI Sandbox modes.',
            'Implemented Minimax with Alpha-Beta pruning, tunable search depth, and heuristic weights across 6×5, 9×6, and 10×8 boards.',
            'Packaged and published a working Android APK release build.'
        ]
    },
    'Computer Architecture Units': {
        highlights: [
            'Designed custom processor unit architectures and control logic simulations.',
            'Implemented a 32-bit IEEE floating-point adder and 4-bit ALU hardware logic units.'
        ]
    },
    'Angry Birds & JavaFX OOP': {
        highlights: [
            'Built a desktop Angry Birds physics clone in C++ using the iGraphics library for CSE 102.',
            'Developed an Object-Oriented MVC desktop application in JavaFX for CSE 108.'
        ]
    }
};

function initProjectModal() {
    const modal = document.getElementById('project-modal');
    if (!modal) return;

    const modalBadge = document.getElementById('modal-badge');
    const modalTitle = document.getElementById('modal-title');
    const modalSummary = document.getElementById('modal-summary');
    const modalHighlights = document.getElementById('modal-highlights');
    const modalTech = document.getElementById('modal-tech');
    const modalLinks = document.getElementById('modal-links');
    const modalClose = document.getElementById('modal-close');

    const closeModal = () => {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    };

    const openModal = (card) => {
        const badgeText = card.querySelector('.project-badge')?.textContent?.trim() || 'Project';
        const titleText = card.querySelector('.work-info h4')?.textContent?.trim() || '';
        const summaryText = card.querySelector('.work-info > p')?.textContent?.trim() || '';
        const techText = card.querySelector('.tech-used p')?.textContent?.trim() || '';
        const cardAnchors = Array.from(card.querySelectorAll('.work-icon a'));

        modalBadge.textContent = badgeText;
        modalTitle.textContent = titleText;
        modalSummary.textContent = summaryText;

        const details = PROJECT_DETAILS[titleText];
        const bullets = details?.highlights || [summaryText];
        modalHighlights.innerHTML = '';
        bullets.forEach((item) => {
            const li = document.createElement('li');
            li.textContent = item;
            modalHighlights.appendChild(li);
        });

        modalTech.innerHTML = '';
        techText.split(',').map((t) => t.trim()).filter(Boolean).forEach((tech) => {
            const span = document.createElement('span');
            span.className = 'modal-tech-chip';
            span.textContent = tech;
            modalTech.appendChild(span);
        });

        modalLinks.innerHTML = '';
        cardAnchors.forEach((anchor) => {
            const linkBtn = document.createElement('a');
            linkBtn.className = 'btn';
            linkBtn.href = anchor.getAttribute('href') || '#';
            const label = anchor.querySelector('.tooltip')?.textContent?.trim() || 'Open Link';
            const iconClass = anchor.querySelector('i')?.className || 'bx bx-link-external';
            linkBtn.innerHTML = `<i class="${iconClass}"></i><span>${label}</span>`;

            if (anchor.classList.contains('nav-jump')) {
                const targetIdx = Number(anchor.dataset.section);
                linkBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    closeModal();
                    if (!Number.isNaN(targetIdx)) navigateToSection(targetIdx);
                });
            } else {
                linkBtn.target = '_blank';
                linkBtn.rel = 'noopener noreferrer';
            }
            modalLinks.appendChild(linkBtn);
        });

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    };

    projectCards.forEach((card) => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('.work-icon a')) return;
            openModal(card);
        });
    });

    modalClose?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('open')) {
            closeModal();
        }
    });
}
// [/IDEA #5]

// [IDEA #6]: Added Night / Day theme switcher (persisted in localStorage) and one-click Copy Email handler
function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    const icon = document.getElementById('theme-icon');
    const label = document.getElementById('theme-label');
    if (!toggleBtn) return;

    const applyTheme = (isLight) => {
        document.body.classList.toggle('light-theme', isLight);
        if (icon) {
            icon.className = isLight ? 'bx bx-moon' : 'bx bx-sun';
        }
        if (label) {
            label.textContent = isLight ? 'Night' : 'Day';
        }
        toggleBtn.setAttribute('aria-label', isLight ? 'Switch to Night theme' : 'Switch to Day theme');

        const activeIdx = Array.from(sections).findIndex((s) => s.classList.contains('active'));
        if (activeIdx >= 0) {
            particleSystems.get(activeIdx)?.stop();
            particleSystems.get(activeIdx)?.start();
        }
    };

    const saved = localStorage.getItem('portfolio_theme');
    if (saved === 'light') {
        applyTheme(true);
    }

    toggleBtn.addEventListener('click', () => {
        const nextIsLight = !document.body.classList.contains('light-theme');
        localStorage.setItem('portfolio_theme', nextIsLight ? 'light' : 'dark');
        applyTheme(nextIsLight);
    });
}

function initCopyEmail() {
    const copyBtn = document.getElementById('copy-email-btn');
    const copyText = document.getElementById('copy-email-text');
    if (!copyBtn) return;

    const email = 'sudipsaha00002@gmail.com';
    copyBtn.addEventListener('click', async () => {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(email);
            } else {
                const ta = document.createElement('textarea');
                ta.value = email;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            if (copyText) copyText.textContent = 'Copied!';
            if (formStatus) formStatus.textContent = 'Email address copied: sudipsaha00002@gmail.com';
            setTimeout(() => {
                if (copyText) copyText.textContent = 'Copy Email';
            }, 2000);
        } catch {
            if (formStatus) formStatus.textContent = 'Email: sudipsaha00002@gmail.com';
        }
    });
}
// [/IDEA #6]

document.addEventListener('DOMContentLoaded', () => {
    console.log('Sections found:', sections.length);
    initParticles();
    particleSystems.get(0)?.start();
    // [IDEA #1]: Start typed role rotation on load
    initTypedRole();
    // [/IDEA #1]
    // [IDEA #5]: Initialize project case-study modal
    initProjectModal();
    // [/IDEA #5]
    // [IDEA #6]: Initialize theme toggle and Copy Email button
    initThemeToggle();
    initCopyEmail();
    // [/IDEA #6]
});