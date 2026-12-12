<script setup lang="ts">
import { ref, watch } from "vue";
import NavFooter from "@/components/NavFooter.vue";
import { useGsap, gsap } from "@/motion";
import { introDone } from "@/motion/intro";

const hero = ref<HTMLElement | null>(null);

useGsap(hero, reduced => {
    // Slow parallax on the team photo as the page scrolls away
    if (!reduced) {
        gsap.to(".hero-bg", {
            yPercent: 18,
            ease: "none",
            scrollTrigger: { trigger: hero.value, start: "top top", end: "bottom top", scrub: true },
        });
    }
    if (reduced) return;

    // Lights out: the title launches in, held until the opening flag has cleared
    // so nothing animates underneath it.
    const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
    tl.from(".hero-title > span", { xPercent: -40, skewX: 18, opacity: 0, duration: 0.9, stagger: 0.08 }).from(
        ".hero-copy .eyebrow, .hero-sub, .hero-crest",
        { y: 16, opacity: 0, duration: 0.6, stagger: 0.06 },
        "<0.15",
    );

    if (introDone.value) tl.play();
    else {
        const stop = watch(introDone, done => {
            if (!done) return;
            stop();
            tl.play();
        });
    }
});
</script>

<template>
    <div class="home">
        <section ref="hero" class="hero" aria-labelledby="hero-title">
            <div class="hero-bg" aria-hidden="true"></div>
            <div class="hero-inner container">
                <div class="hero-copy">
                    <p class="eyebrow">University of Guelph · Formula SAE</p>
                    <h1 id="hero-title" class="hero-title"><span>Gryphon</span> <span>Racing</span></h1>
                    <p class="hero-sub">Student-designed, student-built race cars since 2002.</p>
                    <img class="hero-crest" src="/media/crest.svg" width="88" height="88" alt="Gryphon Racing crest" />
                </div>
            </div>
        </section>
        <div class="after_hero">
            <div class="additional_info">
                <div class="about_us_section">
                    <div class="about_us">
                        <h2>About Us</h2>
                        <p>
                            Gryphon Racing is a student-led engineering team at the University of Guelph that designs and builds race cars for Formula Student competitions. The team provides students
                            with real-world engineering experience by working hands-on to design, build, test, and troubleshoot a high-performance vehicle. Through this process, members are able to
                            explore and pursue their passion for engineering in a practical, team-based environment. <br /><br />
                            Founded in 2002, Gryphon Racing has built 19 cars and competed in events such as Formula Michigan and the Toronto Shootout. Over the years, the team has evolved from
                            producing small-displacement, gas-powered vehicles to developing electric vehicles featuring advanced aerodynamics and custom-designed systems.
                        </p>
                    </div>
                    <div class="about_us_img">
                        <img src="/media/grc22_showcase.webp" width="1000" height="667" alt="Gryphon Racing 2024" />
                    </div>
                </div>
                <div class="our_cars_section">
                    <div class="our_cars">
                        <h2>Recent Cars</h2>
                        <div class="car_listings">
                            <div>
                                <h3>GRC26</h3>
                                <p>
                                    GRC26 marks the team's first internal combustion entry to competition since GRC19, built around a CBR600RR engine. The car debuts a full aerodynamics package for
                                    the first time in team history, including a front wing, sidepods, a rear wing, and a floor, giving the team its most aggressive aero platform to date.
                                </p>
                                <img class="car_portrait" src="/current_cars/grc26_driver.webp" width="1000" height="667" alt="GRC26 Driver" />
                            </div>
                            <div>
                                <h3>GRC22</h3>
                                <p>
                                    GRC22 marks a major milestone for Gryphon Racing as our first fully electric car, featuring an advanced aerodynamic design and countless hours of dedicated
                                    development into a custom gearbox, differential, and custom Vehicle Control Unit.
                                </p>
                                <img class="car_portrait" src="/current_cars/grc22_our_cars.webp" width="1000" height="667" alt="GRC22 Car Portrait" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <NavFooter></NavFooter>
        </div>
    </div>
</template>

<style scoped>
.hero {
    position: relative;
    min-height: 100vh;
    min-height: 100svh;
    display: flex;
    align-items: center;
    overflow: hidden;
    isolation: isolate;
}

/* Team photo, darkened toward the text side so the copy stays readable */
.hero-bg {
    position: absolute;
    inset: -10% 0 0;
    z-index: -1;
    background:
        linear-gradient(90deg, rgb(0 0 0 / 0.85) 0%, rgb(0 0 0 / 0.45) 55%, rgb(0 0 0 / 0.2) 100%),
        linear-gradient(0deg, var(--gr-black) 0%, transparent 35%),
        url("/media/grc26_michigan_team.webp") center / cover no-repeat;
}

.hero-inner {
    padding-block: calc(5em + 24px) 48px;
}

.hero-title {
    margin: 0.2em 0 0.25em;
    font-size: clamp(3rem, 1.6rem + 7vw, 8.5rem);
    line-height: 0.88;
    letter-spacing: -0.01em;
}

.hero-title > span {
    display: block;
    font-style: italic;
}

.hero-title > span:last-child {
    color: var(--gr-red);
}

.hero-sub {
    margin: 0;
    max-width: 30ch;
    font-size: var(--step-1);
    line-height: 1.35;
    color: var(--text);
}

.hero-crest {
    display: block;
    width: clamp(64px, 6vw, 88px);
    height: auto;
    margin-top: 1.6em;
}

@media screen and (max-width: 900px) {
    .hero {
        align-items: flex-start;
    }

    .hero-bg {
        background:
            linear-gradient(180deg, rgb(0 0 0 / 0.9) 0%, rgb(0 0 0 / 0.35) 40%, var(--gr-black) 100%),
            url("/media/grc22_background.webp") center / cover no-repeat;
    }

    .hero-crest {
        display: none;
    }
}

.additional_info {
    display: flex;
    justify-content: center;
    flex-direction: column;
    background-color: var(--gryphon-black);
    color: var(--gryphon-white);
}

.about_us_section {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    gap: 0;
    margin-bottom: 60px;
}

.about_us {
    justify-content: center;
    flex-direction: column;
    line-height: 250%;
    display: flex;
    flex: 1;
    padding: 0 40px;
}

.about_us h2 {
    margin-bottom: 0;
    font-size: 2.4em;
    text-decoration: underline;
    text-underline-offset: 10px;
    text-decoration-color: var(--gryphon-red);
}

.about_us p {
    line-height: 150%;
    font-size: 1.2em;
}

.about_us_img {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
}

.about_us_img > img {
    width: 100%;
    height: auto;
    border-radius: 0;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
}

.our_cars_section {
    padding: 0;
    margin-bottom: 60px;
}

.our_cars {
    justify-content: center;
    flex-direction: column;
    line-height: 250%;
    display: flex;
    padding: 0 15%;
}

.our_cars > h2 {
    margin-bottom: 0;
    font-size: 2.4em;
    text-decoration: underline;
    text-underline-offset: 10px;
    text-decoration-color: var(--gryphon-red);
}

.car_listings {
    flex-direction: row;
    display: flex;
    padding: 0;
    justify-content: space-between;
}

.car_listings > div {
    width: 45%;
}

@media screen and (max-width: 1000px) {
    .car_listings {
        flex-direction: column;
        justify-content: center;
    }
    .car_listings > div {
        width: 100%;
    }

    .our_cars {
        padding: 0 var(--gutter);
    }
}

@media screen and (max-width: 1625px) {
    .about_us_section {
        padding: 6vh var(--gutter);
        flex-direction: column;
    }

    .about_us {
        padding: 0;
    }

    .about_us_img > img {
        flex-direction: column;
        justify-content: center;
        border-radius: 20px;
    }
}

.car_listings > div > h3 {
    margin-bottom: 0;
}

.car_listings > div > p {
    margin-top: 0;
    line-height: 130%;
    font-size: 1.2em;
}

.car_portrait {
    width: 100%;
    height: auto;
    border-radius: 20px;
}
</style>
