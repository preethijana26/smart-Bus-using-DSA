#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* =========================================================
   SMARTBUS
   BUS RESERVATION MANAGEMENT SYSTEM
   PHASE 1 - DATA STRUCTURES IMPLEMENTATION

   Linked List -> Reservation Records
   Queue       -> Waiting List
   Stack       -> Reservation History
   ========================================================= */


/* =========================================================
   PASSENGER REGISTRATION
   ========================================================= */

struct User
{
    char name[50];
    char phone[20];
    char username[30];
    char password[30];
};

struct User registeredUser;
int isRegistered = 0;


/* Register Passenger */

void registerPassenger()
{
    printf("\n============================================\n");
    printf("           SMARTBUS REGISTRATION\n");
    printf("============================================\n");

    printf("Enter Passenger Name : ");
    scanf(" %[^\n]", registeredUser.name);

    printf("Enter Phone Number   : ");
    scanf(" %19s", registeredUser.phone);

    printf("Create Username      : ");
    scanf(" %29s", registeredUser.username);

    printf("Create Password      : ");
    scanf(" %29s", registeredUser.password);

    isRegistered = 1;

    printf("\n============================================\n");
    printf("       REGISTRATION SUCCESSFUL!\n");
    printf("============================================\n");
    printf("Welcome, %s!\n", registeredUser.name);
}


/* Login */

int loginPassenger()
{
    char username[30];
    char password[30];

    if (isRegistered == 0)
    {
        printf("\nPlease register first!\n");
        return 0;
    }

    printf("\n============================================\n");
    printf("              SMARTBUS LOGIN\n");
    printf("============================================\n");

    printf("Enter Username : ");
    scanf(" %29s", username);

    printf("Enter Password : ");
    scanf(" %29s", password);

    if (strcmp(username, registeredUser.username) == 0 &&
        strcmp(password, registeredUser.password) == 0)
    {
        printf("\nLogin successful!\n");
        printf("Welcome back, %s!\n", registeredUser.name);
        return 1;
    }
    else
    {
        printf("\nInvalid username or password!\n");
        return 0;
    }
}


/* =========================================================
   LINKED LIST
   Used for storing reservation records
   ========================================================= */

struct Reservation
{
    int bookingID;
    char passengerName[50];
    char phone[20];
    char source[50];
    char destination[50];
    char journeyDate[20];
    int seatNumber;

    struct Reservation *next;
};

struct Reservation *reservationHead = NULL;


/* Add Reservation */

void addReservation()
{
    struct Reservation *newNode;
    struct Reservation *temp;

    newNode = (struct Reservation *)malloc(sizeof(struct Reservation));

    if (newNode == NULL)
    {
        printf("\nMemory allocation failed!\n");
        return;
    }

    printf("\n====================================\n");
    printf("        ADD BUS RESERVATION\n");
    printf("====================================\n");

    printf("Enter Booking ID       : ");
    scanf("%d", &newNode->bookingID);

    printf("Enter Passenger Name   : ");
    scanf(" %[^\n]", newNode->passengerName);

    printf("Enter Phone Number     : ");
    scanf(" %19s", newNode->phone);

    printf("Enter Source           : ");
    scanf(" %[^\n]", newNode->source);

    printf("Enter Destination      : ");
    scanf(" %[^\n]", newNode->destination);

    printf("Enter Journey Date     : ");
    scanf(" %19s", newNode->journeyDate);

    printf("Enter Seat Number      : ");
    scanf("%d", &newNode->seatNumber);

    newNode->next = NULL;

    if (reservationHead == NULL)
    {
        reservationHead = newNode;
    }
    else
    {
        temp = reservationHead;

        while (temp->next != NULL)
        {
            temp = temp->next;
        }

        temp->next = newNode;
    }

    printf("\nReservation added successfully!\n");
}


/* Display Reservations */

void displayReservations()
{
    struct Reservation *temp;

    if (reservationHead == NULL)
    {
        printf("\nNo reservation records found.\n");
        return;
    }

    temp = reservationHead;

    printf("\n==============================================\n");
    printf("          SMARTBUS RESERVATION RECORDS\n");
    printf("==============================================\n");

    while (temp != NULL)
    {
        printf("\nBooking ID    : %d", temp->bookingID);
        printf("\nPassenger     : %s", temp->passengerName);
        printf("\nPhone         : %s", temp->phone);
        printf("\nSource        : %s", temp->source);
        printf("\nDestination   : %s", temp->destination);
        printf("\nJourney Date  : %s", temp->journeyDate);
        printf("\nSeat Number   : %d", temp->seatNumber);
        printf("\n----------------------------------------------");

        temp = temp->next;
    }

    printf("\n");
}


/* Cancel Reservation */

void cancelReservation()
{
    struct Reservation *temp;
    struct Reservation *previous;

    int bookingID;

    if (reservationHead == NULL)
    {
        printf("\nNo reservations available.\n");
        return;
    }

    printf("\nEnter Booking ID to cancel: ");
    scanf("%d", &bookingID);

    temp = reservationHead;
    previous = NULL;

    while (temp != NULL && temp->bookingID != bookingID)
    {
        previous = temp;
        temp = temp->next;
    }

    if (temp == NULL)
    {
        printf("\nBooking ID not found.\n");
        return;
    }

    if (previous == NULL)
    {
        reservationHead = temp->next;
    }
    else
    {
        previous->next = temp->next;
    }

    free(temp);

    printf("\nReservation cancelled successfully!\n");
}


/* =========================================================
   QUEUE
   Used for passenger waiting list
   ========================================================= */

struct Passenger
{
    char name[50];
    char phone[20];

    struct Passenger *next;
};

struct Passenger *front = NULL;
struct Passenger *rear = NULL;


/* Add Passenger to Queue */

void addWaitingPassenger()
{
    struct Passenger *newPassenger;

    newPassenger =
        (struct Passenger *)malloc(sizeof(struct Passenger));

    if (newPassenger == NULL)
    {
        printf("\nMemory allocation failed!\n");
        return;
    }

    printf("\n====================================\n");
    printf("          ADD TO WAITING LIST\n");
    printf("====================================\n");

    printf("Enter Passenger Name : ");
    scanf(" %[^\n]", newPassenger->name);

    printf("Enter Phone Number   : ");
    scanf(" %19s", newPassenger->phone);

    newPassenger->next = NULL;

    if (rear == NULL)
    {
        front = rear = newPassenger;
    }
    else
    {
        rear->next = newPassenger;
        rear = newPassenger;
    }

    printf("\nPassenger added to waiting list.\n");
}


/* Remove Passenger from Queue */

void removeWaitingPassenger()
{
    struct Passenger *temp;

    if (front == NULL)
    {
        printf("\nWaiting list is empty.\n");
        return;
    }

    temp = front;

    printf("\nPassenger served: %s\n", temp->name);

    front = front->next;

    if (front == NULL)
    {
        rear = NULL;
    }

    free(temp);
}


/* Display Queue */

void displayWaitingList()
{
    struct Passenger *temp;

    if (front == NULL)
    {
        printf("\nWaiting list is empty.\n");
        return;
    }

    temp = front;

    printf("\n====================================\n");
    printf("           WAITING LIST\n");
    printf("====================================\n");

    while (temp != NULL)
    {
        printf("\nPassenger Name : %s", temp->name);
        printf("\nPhone Number   : %s", temp->phone);
        printf("\n------------------------------------");

        temp = temp->next;
    }

    printf("\n");
}


/* =========================================================
   STACK
   Used for reservation history
   ========================================================= */

struct History
{
    char action[100];

    struct History *next;
};

struct History *top = NULL;


/* Push History */

void addHistory()
{
    struct History *newHistory;

    newHistory =
        (struct History *)malloc(sizeof(struct History));

    if (newHistory == NULL)
    {
        printf("\nMemory allocation failed!\n");
        return;
    }

    printf("\n====================================\n");
    printf("        ADD RESERVATION HISTORY\n");
    printf("====================================\n");

    printf("Enter History / Action: ");
    scanf(" %[^\n]", newHistory->action);

    newHistory->next = top;

    top = newHistory;

    printf("\nHistory added successfully.\n");
}


/* Pop History */

void removeHistory()
{
    struct History *temp;

    if (top == NULL)
    {
        printf("\nHistory stack is empty.\n");
        return;
    }

    temp = top;

    printf("\nRemoved latest history: %s\n",
           temp->action);

    top = top->next;

    free(temp);
}


/* Display Stack */

void displayHistory()
{
    struct History *temp;

    if (top == NULL)
    {
        printf("\nNo reservation history available.\n");
        return;
    }

    temp = top;

    printf("\n====================================\n");
    printf("       SMARTBUS RESERVATION HISTORY\n");
    printf("====================================\n");

    while (temp != NULL)
    {
        printf("\n%s", temp->action);
        printf("\n------------------------------------");

        temp = temp->next;
    }

    printf("\n");
}


/* =========================================================
   RESERVATION MENU
   ========================================================= */

void reservationMenu()
{
    int choice;

    do
    {
        printf("\n\n============================================\n");
        printf("              🚌 SMARTBUS\n");
        printf("       BUS RESERVATION MANAGEMENT\n");
        printf("============================================\n");

        printf("\n--- LINKED LIST : RESERVATIONS ---");
        printf("\n1. Add Reservation");
        printf("\n2. View Reservations");
        printf("\n3. Cancel Reservation");

        printf("\n\n--- QUEUE : WAITING LIST ---");
        printf("\n4. Add Passenger to Waiting List");
        printf("\n5. Serve Passenger");
        printf("\n6. View Waiting List");

        printf("\n\n--- STACK : HISTORY ---");
        printf("\n7. Add History");
        printf("\n8. Remove Latest History");
        printf("\n9. View History");

        printf("\n\n10. Logout");

        printf("\n\nEnter your choice: ");
        scanf("%d", &choice);

        switch (choice)
        {
            case 1:
                addReservation();
                break;

            case 2:
                displayReservations();
                break;

            case 3:
                cancelReservation();
                break;

            case 4:
                addWaitingPassenger();
                break;

            case 5:
                removeWaitingPassenger();
                break;

            case 6:
                displayWaitingList();
                break;

            case 7:
                addHistory();
                break;

            case 8:
                removeHistory();
                break;

            case 9:
                displayHistory();
                break;

            case 10:
                printf("\nLogged out successfully.\n");
                break;

            default:
                printf("\nInvalid choice! Please try again.\n");
        }

    } while (choice != 10);
}


/* =========================================================
   MAIN MENU
   ========================================================= */

int main()
{
    int choice;

    do
    {
        printf("\n\n============================================\n");
        printf("              🚌 SMARTBUS\n");
        printf("       BUS RESERVATION MANAGEMENT\n");
        printf("============================================\n");

        printf("\n1. Register Passenger");
        printf("\n2. Login");
        printf("\n3. Exit");

        printf("\n\nEnter your choice: ");
        scanf("%d", &choice);

        switch (choice)
        {
            case 1:
                registerPassenger();
                break;

            case 2:
                if (loginPassenger())
                {
                    reservationMenu();
                }
                break;

            case 3:
                printf("\n====================================\n");
                printf(" Thank you for using SmartBus! 🚌\n");
                printf("====================================\n");
                break;

            default:
                printf("\nInvalid choice! Please try again.\n");
        }

    } while (choice != 3);

    return 0;
}