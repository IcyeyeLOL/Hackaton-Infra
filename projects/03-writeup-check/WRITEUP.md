# Sample submission: fake Twilio

## Problem
When a phone call arrives, Twilio sends your app a signed web request called a webhook. If your app skips the signature check, anyone who finds its address can send it requests. To test that check against real Twilio, you need an account, a tunnel and a phone.

## What it does
Fake Twilio signs a request and posts it to a small app on your own machine. The app answers in TwiML, the XML that tells Twilio what to say and do. When the signature is correct, the app asks for speech and repeats what the caller said, with XML characters escaped [c3]. The app returns a 403 for a missing, short or wrong signature [c2]. It returns a 413 for an oversized body [c4]. Fake Twilio refuses any target that is not plain http on loopback [c5].

## How it was built
The app and fake Twilio are 105 lines in 2 files [c7]. They import only Node built-ins [c8]. The signature code matches 2 known vectors [c6], and all 26 tests pass [c1].

## How AI was used
We make no claim about AI use in fake Twilio, because our evidence does not record any.

## What is next
We will call the app from real Twilio. We have not done that yet, so live TLS, tunnel URL rewriting, retries and speech recognition are untested [c9].
