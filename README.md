<img src="web/logo.svg" width="56" alt="">

# Cause or coincidence?

A machine of dials with hidden wires. When two dials move together, one may drive the other, or a third may drive both. Find out which.

**[Play it](https://sushan-adhikari.github.io/cause-or-coincidence/)**

![Three dials on a panel. A is held, and wires lead from A to B and C](screenshot.png)

## How to play

1. Turn a dial. It stays where you leave it, and the dials it drives follow.
2. Draw a wire: press the socket under the cause, then the socket under the effect. The same two again take it out.
3. If one dial reaches another through a third, hold the third one still. Does the last one still follow? If not, there is no direct wire.

There are six machines, each about one idea, and then random ones with four or five dials. With the keyboard, use Tab, the arrow keys to turn, and Escape to let go.

## How it works

Every dial moves a little by itself and adds what comes through its wires. All dials follow in the same moment, so watching never shows which one was first. A dial that you hold ignores its wires and still drives the others.

In statistics this is a linear structural causal model, and holding a dial is an intervention. From watching alone, `A → B` and `B → A` can look the same. With enough turning and holding, all wires can be found. That is the idea of learning causes from experiments, the field I want to work in.

`web/machine.js` is the machine and `web/app.js` the panel.

## Run it and test it

There is nothing to install or build.

```sh
git clone https://github.com/Sushan-Adhikari/cause-or-coincidence.git
cd cause-or-coincidence
make serve    # http://localhost:8033
make test     # Node 20 or newer
```

The tests check that a common cause makes two dials move together by the calculated amount and that holding it stops this, that turning an effect does not move its cause, and that a simple strategy solves all six machines and 200 random ones.

## Limits

Real causes are rarely this simple: here all effects are straight lines, nothing runs in circles, and you can hold anything you like. In medicine or economics that is often not possible.

Made in December 2026. [MIT](LICENSE)
