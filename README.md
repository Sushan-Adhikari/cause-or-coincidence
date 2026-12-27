<img src="web/logo.svg" width="56" alt="">

# Cause or coincidence?

A machine of dials with hidden wires. When two dials move together, one may drive the other, or a third may drive both. Find out which.

**[Play it](https://sushan-adhikari.github.io/cause-or-coincidence/)**

![Three dials on a panel. A is held, and wires lead from A to B and C](screenshot.png)

## How to play

1. Turn a dial. It stays where you leave it, and the dials it drives follow.
2. Draw a wire: press the socket under the cause, then the socket under the effect. The same two again take it out.
3. If one dial reaches another through a third, hold the third one still. Does the last one still follow? If not, there is no direct wire.

If you are stuck, open **What does the evidence say so far?** It shows how likely each wire is and which dial to turn next.

There are six machines, each about one idea, and then random ones with four or five dials. With the keyboard, use Tab, the arrow keys to turn, and Escape to let go.

## How it works

**[The page in the game](https://sushan-adhikari.github.io/cause-or-coincidence/how.html)** has this with experiments you can run, the math and the limits.

Every dial moves a little by itself and adds what comes through its wires. All dials follow in the same moment, so watching never shows which one was first. A dial that you hold ignores its wires and still drives the others.

In statistics this is a linear structural causal model, and holding a dial is an intervention. From watching alone, `A → B` and `B → A` can look the same. With enough turning and holding, all wires can be found. That is the idea of learning causes from experiments, the field I want to work in.

## What the evidence says

![Two dials that were only watched: "A drives B" and "B drives A" have 49% each](belief.png)

The view under the panel is Bayesian. It starts with no opinion, so every way to wire the dials without going in circles is equally likely: 3 for two dials, 25 for three, 543 for four and 29,281 for five. Twice a second it looks at the dials, scores all of them with Bayes' rule, and adds up the ones that contain each wire.

- The score is the [BGe marginal likelihood](https://arxiv.org/abs/1302.6808) of Geiger and Heckerman. It averages over all strengths and amounts of noise. Wirings that watching cannot tell apart get exactly the same score, so two connected dials stay at 50 to 50 however long you watch.
- A held dial says nothing about its own causes ([Cooper and Yoo, 1999](https://arxiv.org/abs/1301.6686)). That is what breaks the tie when you turn one.
- The dials move slowly, so two looks in a row are not independent. The slow part is taken out first, otherwise it would become too sure too quickly.

In a test with 300 random machines of three and four dials it was at least 90% sure of 832 wires, and right about 831 of them. The wiring it found most likely was exactly right in 271 machines.

`web/machine.js` is the machine, `web/belief.js` the Bayesian part and `web/app.js` the panel.

## Run it and test it

There is nothing to install or build.

```sh
git clone https://github.com/Sushan-Adhikari/cause-or-coincidence.git
cd cause-or-coincidence
make serve    # http://localhost:8033
make test     # Node 20 or newer
```

The tests check that a common cause makes two dials move together by the calculated amount and that holding it stops this, that turning an effect does not move its cause, and that a simple strategy solves all six machines and 200 random ones. For the Bayesian part they check that the number of wirings is the known one, that watching never decides a direction, that wirings which look the same get the same score, and the test with 300 machines above.

## Limits

Real causes are rarely this simple: here all effects are straight lines, nothing runs in circles, and you can hold anything you like. In medicine or economics that is often not possible.

Made in December 2026. [MIT](LICENSE)
