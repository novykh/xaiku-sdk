# Behavioral Spec: Chat-app coaching
# Last Updated: 2026-12-13

Feature: Chat-app coaching
  A marketer can get the same xaiku coaching from any assistant, so they can test their copy without knowing how any of it is wired together.

  Scenario: Signing in from any assistant
    Given the marketer is not signed in to xaiku
    When the assistant gets the marketer signed in
    Then the marketer is told a sign-in window will open
    And no particular assistant is named

  Scenario: Coaching installed but xaiku not connected
    Given the marketer has the coaching but has not connected xaiku
    When the marketer asks for help testing a headline
    Then the marketer is told to connect xaiku first
    And no copy or numbers are made up in the meantime

  Scenario: Hitting a plan limit
    Given the marketer has reached the limit of their plan
    When the assistant explains what happened
    Then the limit is explained in plain words
    And archiving a test the marketer names is offered
    And the marketer is not pushed to upgrade

  Scenario: Website copy with no developer skills
    Given the marketer wants to test copy on their website but cannot change the website
    When the assistant helps with the setup
    Then the marketer gets one message to forward to a developer
    And the marketer is never asked to run anything

  Scenario: First message in a chat app
    Given the marketer mentions xaiku for the first time in a chat app
    When the assistant greets the marketer
    Then the assistant does not claim xaiku is connected before xaiku has answered

  Scenario: The Claude package
    Given the package for the Claude app is built
    When the marketer looks at what is inside
    Then all 15 guides are included
    And the xaiku connection is included
    And nothing that only works in a coding tool is included

  Scenario: The ChatGPT package
    Given the package for ChatGPT is built
    When the marketer looks at what is inside
    Then all 15 guides are included
    And the xaiku connection is included
    And sign-in goes through xaiku's own sign-in page
    And no secrets are included
